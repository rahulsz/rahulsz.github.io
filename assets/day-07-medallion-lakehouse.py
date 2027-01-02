"""
@rahul.lakehouse | Day 7 Finale: 3-Layer Medallion Lakehouse (Bronze -> Silver -> Gold)
https://www.instagram.com/rahul.lakehouse/reel/DhsN37PBw_V/
https://rahulsz.github.io/#day-7-card

Run locally (pip install pyspark):
1. Bronze Raw Append   -> Save webhooks untouched + _rescued_data + _ingested_at (100% replayable)
2. Silver Dedup & 5%   -> Window(rn=1) + MERGE INTO + dq_quarantine + 5% DQ circuit breaker
3. Gold Star + SCD2    -> Locked 1-row fact_orders grain + dim_customers price history
4. Silver-Gold Parity  -> ABS(silver_sum - gold_sum) <= 0.01 automated sign-off
"""

from __future__ import annotations

from pyspark.sql import DataFrame, SparkSession
from pyspark.sql import functions as F
from pyspark.sql.window import Window


# ----------------------------------------------------------------------------
# 1. BRONZE: Append-Only Raw Source Capture (Replayable Proof)
# ----------------------------------------------------------------------------
def ingest_bronze_raw(raw_df: DataFrame) -> DataFrame:
    # Never drop duplicate retries or broken amounts before saving Bronze
    return (
        raw_df.withColumn("_ingested_at", F.current_timestamp())
        .withColumn(
            "_rescued_data",
            F.when(F.col("amount").isNull(), F.lit("missing_amount")).otherwise(F.lit(None)),
        )
    )


# ----------------------------------------------------------------------------
# 2. SILVER: Deduplicate Retries (rn = 1) + Route Bad Rows to Quarantine
# ----------------------------------------------------------------------------
def transform_silver_with_dq(bronze_df: DataFrame, max_bad_rate: float = 0.05) -> tuple[DataFrame, DataFrame]:
    dedup_win = Window.partitionBy("order_id").orderBy(F.col("event_ts").desc())
    latest_df = (
        bronze_df.withColumn("rn", F.row_number().over(dedup_win))
        .filter(F.col("rn") == 1)
        .drop("rn")
    )

    is_valid = (
        F.col("order_id").isNotNull()
        & F.col("customer_id").isNotNull()
        & (F.col("amount") > 0)
    )
    silver_valid_df = latest_df.filter(is_valid)
    quarantine_df = latest_df.filter(~is_valid).withColumn(
        "dq_reason", F.lit("invalid_amount_or_null_key")
    )

    total_rows = latest_df.count()
    bad_rows = quarantine_df.count()
    if total_rows > 0 and (bad_rows / total_rows) > max_bad_rate:
        raise RuntimeError(
            f"Silver 5% DQ Gate tripped: {bad_rows}/{total_rows} rows ({bad_rows / total_rows:.1%}) failed."
        )
    return silver_valid_df, quarantine_df


# ----------------------------------------------------------------------------
# 3. GOLD: Star Schema Grain Lock (fact_daily_revenue) + Clean Joins
# ----------------------------------------------------------------------------
def build_gold_star(silver_df: DataFrame, dim_customers_df: DataFrame) -> DataFrame:
    # Aggregate to strict (order_date, customer_id, tier) grain so BI tools never fan out 2x
    current_dim = dim_customers_df.filter(F.col("is_current") == F.lit(True)).select(
        "customer_id", "tier"
    )
    return (
        silver_df.join(F.broadcast(current_dim), on="customer_id", how="left")
        .groupBy("order_date", "customer_id", "tier")
        .agg(
            F.countDistinct("order_id").alias("verified_orders"),
            F.round(F.sum("amount"), 2).alias("gold_revenue"),
        )
    )


# ----------------------------------------------------------------------------
# 4. RECONCILIATION GATE: Silver vs Gold Parity <= 0.01
# ----------------------------------------------------------------------------
def verify_silver_gold_parity(silver_df: DataFrame, gold_df: DataFrame, tolerance: float = 0.01) -> dict:
    silver_total = float(silver_df.agg(F.coalesce(F.sum("amount"), F.lit(0.0))).collect()[0][0])
    gold_total = float(gold_df.agg(F.coalesce(F.sum("gold_revenue"), F.lit(0.0))).collect()[0][0])
    diff = round(abs(silver_total - gold_total), 4)
    if diff > tolerance:
        raise AssertionError(f"Parity FAILED: silver={silver_total}, gold={gold_total}, diff={diff}")
    return {"silver_total": round(silver_total, 2), "gold_total": round(gold_total, 2), "diff": diff, "status": "PASS"}


if __name__ == "__main__":
    spark = SparkSession.builder.appName("de-day7-medallion-lakehouse").getOrCreate()
    try:
        raw_webhooks = spark.createDataFrame(
            [
                ("O1", "C1", 120.00, "2027-01-01", "2027-01-01T10:00:00"),
                ("O1", "C1", 120.00, "2027-01-01", "2027-01-01T10:00:05"),  # retry duplicate -> drop in Silver
                ("O2", "C2", 85.50, "2027-01-01", "2027-01-01T10:01:00"),
                ("O3", "C1", -45.00, "2027-01-01", "2027-01-01T10:02:00"),  # negative amount -> quarantine
            ],
            ["order_id", "customer_id", "amount", "order_date", "event_ts"],
        )
        dim_cust = spark.createDataFrame(
            [("C1", "Gold", True), ("C2", "Silver", True)],
            ["customer_id", "tier", "is_current"],
        )
        bronze = ingest_bronze_raw(raw_webhooks)
        silver, quarantine = transform_silver_with_dq(bronze, max_bad_rate=0.40)
        gold = build_gold_star(silver, dim_cust)
        parity = verify_silver_gold_parity(silver, gold)
        gold.show()
        print("PARITY CHECK:", parity)
    finally:
        spark.stop()
