"""
@rahul.lakehouse | Day 5 Companion: 4 Core Python Libraries for Data Engineers
https://www.instagram.com/rahul.lakehouse/reel/Dhmd0VXB6gg/
https://rahulsz.github.io/#day-5-card

Run locally (install minimal deps: pip install requests pandas pyarrow boto3 pyspark):
1. requests -> paginated REST API extraction into raw JSON
2. pandas   -> inspect sample CSVs, drop dirty NULL prices, export typed Parquet
3. boto3    -> upload clean Parquet to Amazon S3 & trigger AWS Glue ETL
4. pyspark  -> partition & scale transforms across parallel cluster workers
"""

from __future__ import annotations

import json
from pathlib import Path

import boto3
import pandas as pd
import requests
from pyspark.sql import SparkSession


# ----------------------------------------------------------------------------
# 1. REQUESTS: Pull Paginated REST APIs into Raw JSON
# ----------------------------------------------------------------------------
def extract_paginated_orders(base_url: str, out_dir: Path) -> list[Path]:
    out_dir.mkdir(parents=True, exist_ok=True)
    saved_files: list[Path] = []
    page = 1

    while True:
        resp = requests.get(base_url, params={"page": page, "limit": 100}, timeout=15)
        resp.raise_for_status()
        payload = resp.json()

        items = payload.get("items", [])
        if not items:
            break

        out_path = out_dir / f"orders_p{page}.json"
        out_path.write_text(json.dumps(items, indent=2), encoding="utf-8")
        saved_files.append(out_path)

        if not payload.get("next_cursor"):
            break
        page += 1

    return saved_files


# ----------------------------------------------------------------------------
# 2. PANDAS: Inspect Small Extracts (<1 GB), Catch NULLs & Save Typed Parquet
# ----------------------------------------------------------------------------
def clean_orders_csv_to_parquet(raw_csv: Path, clean_parquet: Path) -> pd.DataFrame:
    df = pd.read_csv(raw_csv)
    print("Raw row count:", len(df))

    # Drop corrupt NULL price rows locally before warehouse ingestion
    clean_df = df.dropna(subset=["price"]).copy()
    clean_df["price"] = clean_df["price"].astype("float64")

    clean_df.to_parquet(clean_parquet, index=False)
    print(f"Saved {len(clean_df)} clean rows -> {clean_parquet}")
    return clean_df


# ----------------------------------------------------------------------------
# 3. BOTO3: Upload Clean Parquet to AWS S3 & Trigger Glue Pipeline
# ----------------------------------------------------------------------------
def upload_and_trigger_glue(
    local_parquet: Path,
    bucket: str,
    s3_key: str,
    glue_job_name: str,
) -> str:
    s3 = boto3.client("s3")
    s3.upload_file(str(local_parquet), bucket, s3_key)
    print(f"Uploaded s3://{bucket}/{s3_key}")

    glue = boto3.client("glue")
    run = glue.start_job_run(
        JobName=glue_job_name,
        Arguments={"--source_key": f"s3://{bucket}/{s3_key}"},
    )
    return run["JobRunId"]


# ----------------------------------------------------------------------------
# 4. PYSPARK: Scale Beyond Single-Node RAM Limits Across Parallel Workers
# ----------------------------------------------------------------------------
def run_pyspark_gold_transform(bronze_path: str, gold_path: str) -> None:
    spark = SparkSession.builder.appName("de-day5-python-stack").getOrCreate()
    try:
        df = spark.read.parquet(bronze_path)
        valid_df = df.filter(df.price.isNotNull())
        valid_df.repartition(8, "country").write.mode("overwrite").parquet(gold_path)
    finally:
        spark.stop()
