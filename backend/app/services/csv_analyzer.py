import pandas as pd
import json
import numpy as np

def analyze_csv(file_stream, filename: str) -> dict:
    df = pd.read_csv(file_stream)
    
    numeric_columns = df.select_dtypes(include=['number']).columns.tolist()
    categorical_columns = df.select_dtypes(include=['object', 'str', 'category']).columns.tolist()
    
    # Missing values
    missing_values = int(df.isnull().sum().sum())
    missing_values_by_column = df.isnull().sum().to_dict()
    
    # Duplicate rows
    duplicates = int(df.duplicated().sum())

    # Data types
    data_types = {col: str(dtype) for col, dtype in df.dtypes.items()}

    # Preview
    preview = df.head(5).replace({np.nan: None}).to_dict(orient='records')

    # Statistics
    stats = {}
    if numeric_columns:
        desc = df[numeric_columns].describe()
        stats = desc.replace({np.nan: None}).to_dict()

    return {
        "filename": filename,
        "rows": len(df),
        "columns": len(df.columns),
        "column_names": df.columns.tolist(),
        "data_types": data_types,
        "numeric_columns": numeric_columns,
        "categorical_columns": categorical_columns,
        "missing_values": missing_values,
        "missing_values_by_column": missing_values_by_column,
        "duplicates": duplicates,
        "statistics": stats,
        "preview": preview
    }
