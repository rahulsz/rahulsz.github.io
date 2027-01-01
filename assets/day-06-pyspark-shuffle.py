"""
@rahul.lakehouse | Day 6 Companion: PySpark Partition & Wide Shuffle Guide
https://www.instagram.com/rahul.lakehouse/reel/DhpAsXeBLWS/
https://rahulsz.github.io/#day-6-card

Run locally (pip install pyspark):
1. Narrow transforms   -> filter() / select() keep partitions local (0 MB network shuffle)
2. Wide shuffle trap   -> groupBy() / join() move matching keys across workers (spill & OOM risk)
3. Broadcast join fix  -> broadcast(dim) avoids shuffling 100 GB fact partitions
4. Coalesce vs Repart  -> coalesce() shrinks tiny S3 Parquet files without full shuffle
"""

from __future__ import annotations

from pyspark.sql import DataFrame, SparkSession
from pyspark.sql import functions as F


# ----------------------------------------------------------------------------
# 1. NARROW TRANSFORMS: Zero Cross-Worker Network Movement
# ----------------------------------------------------------------------------
def run_narrow_transforms(orders_df: DataFrame) -> DataFrame:
    # Each partition filters and projects rows independently inside its own executor
    return (
        orders_df.filter(F.col("amount") > 0)
        .select("order_id", "customer_id", "amount")
        .withColumn("amount_usd", F.round(F.col("amount"), 2))
    )


# ----------------------------------------------------------------------------
# 2. WIDE SHUFFLE TRAP: groupBy / Large Join Moves Keys Across Network
# ----------------------------------------------------------------------------
def wide_shuffle_summary(orders_df: DataFrame) -> DataFrame:
    # groupBy requires all identical customer_id rows to converge over network
    # Skewed keys (e.g., NULL or bulk accounts) can spill to disk and trigger OOM
    return orders_df.groupBy("customer_id").agg(
        F.count("*").alias("order_count"),
        F.sum("amount").alias("total_spend"),
    )


# ----------------------------------------------------------------------------
# 3. BROADCAST JOIN FIX: Eliminate Large Fact Table Shuffles
# ----------------------------------------------------------------------------
def run_broadcast_join(fact_orders_df: DataFrame, dim_customers_df: DataFrame) -> DataFrame:
    # Sends small dimension table to every executor; fact partitions stay in place
    return fact_orders_df.join(
        F.broadcast(dim_customers_df),
        on="customer_id",
        how="left",
    )


# ----------------------------------------------------------------------------
# 4. OUTPUT FILE HYGIENE: coalesce() vs repartition() Before Parquet Write
# ----------------------------------------------------------------------------
def write_clean_parquet(df: DataFrame, s3_output: str, rebalance: bool = False) -> None:
    writer_df = df.repartition(16, "order_date") if rebalance else df.coalesce(16)
    writer_df.write.mode("overwrite").parquet(s3_output)


if __name__ == "__main__":
    spark = SparkSession.builder.appName("de-day6-pyspark-shuffle").getOrCreate()
    try:
        sample = spark.createDataFrame(
            [(1, "C1", 45.0, "2027-01-01"), (2, "C2", 90.0, "2027-01-01")],
            ["order_id", "customer_id", "amount", "order_date"],
        )
        run_narrow_transforms(sample).show()
    finally:
        spark.stop()
