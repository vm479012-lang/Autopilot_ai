
export const dashboardsList = [
  { id: 'q3-customer-churn', title: 'Q3 Customer Churn & Retention Analysis', dataset: 'customer_data_q3.csv', desc: 'Predictive churn modeling and cohort retention rates.', records: '9,551', cols: '21', quality: '98%', date: 'Today' },
  { id: 'sales-performance', title: 'Sales Performance Overview', dataset: 'sales_2026.csv', desc: 'Global sales performance segmented by region and product.', records: '14,200', cols: '15', quality: '100%', date: 'Yesterday' },
];

export const dashboards = {
  'q3-customer-churn': {
    id: 'q3-customer-churn',
    title: 'Q3 Customer Churn & Retention Analysis',
    dataset: 'customer_data_q3.csv',
    kpis: [
      { label: 'TOTAL RECORDS', value: '9,551' },
      { label: 'NUMERIC COLUMNS', value: '8' },
      { label: 'MISSING VALUES', value: '32' },
      { label: 'DUPLICATE ROWS', value: '4' },
    ],
    quality: { completeness: 98, missing: 32, duplicates: 4, fields: 21 },
    charts: [
      { title: 'MRR vs Contract End Proximity', dataKey: 'mrr', data: [ { name: '30 Days', mrr: 12000 }, { name: '60 Days', mrr: 15000 }, { name: '90 Days', mrr: 18000 }, { name: '120 Days', mrr: 17500 } ] },
      { title: 'Churn Risk Score by Account', dataKey: 'count', data: [ { name: 'Low', count: 400 }, { name: 'Medium', count: 300 }, { name: 'High', count: 120 }, { name: 'Critical', count: 45 } ] },
      { title: 'Account Risk Classification', dataKey: 'value', data: [ { name: 'Safe', value: 65 }, { name: 'At Risk', value: 25 }, { name: 'Churning', value: 10 } ] },
      { title: 'Weekly Logins vs MRR Volume', dataKey: 'value', data: [ { name: 'W1', value: 400 }, { name: 'W2', value: 500 }, { name: 'W3', value: 450 }, { name: 'W4', value: 678 }, { name: 'W5', value: 589 } ] }
    ],
    schema: [
      { col: 'account_id', type: 'string / id', status: 'Valid', statusMsg: 'Valid', sample: 'ACC-9921' },
      { col: 'mrr_amount', type: 'numeric / float', status: 'Valid', statusMsg: 'Valid', sample: '1250.00' },
      { col: 'last_login_date', type: 'datetime', status: 'Warning', statusMsg: '3 nulls', sample: '2026-09-24' },
    ],
    insights: [
      "High churn risk accounts (Score > 80) correlate strongly with less than 2 logins per week in the past month.",
      "Accounts with MRR > $5k exhibit significantly higher retention if they use the 'Advanced Analytics' module.",
      "There is a missing value anomaly in 'last_login_date' for recently onboarded enterprise clients."
    ],
    previewColumns: ['#', 'account_id', 'mrr_amount', 'last_login_date', 'status'],
    previewData: [
      { '#': 1, account_id: 'ACC-9921', mrr_amount: '$1,250.00', last_login_date: '2026-09-24', status: 'Active' },
      { '#': 2, account_id: 'ACC-9922', mrr_amount: '$800.00', last_login_date: '2026-09-23', status: 'Active' },
      { '#': 3, account_id: 'ACC-9923', mrr_amount: '$2,100.00', last_login_date: '2026-09-10', status: 'At Risk' },
      { '#': 4, account_id: 'ACC-9924', mrr_amount: '$450.00', last_login_date: '2026-08-30', status: 'Churning' },
    ]
  },
  'sales-performance': {
    id: 'sales-performance',
    title: 'Sales Performance Overview',
    dataset: 'sales_2026.csv',
    kpis: [
      { label: 'TOTAL RECORDS', value: '14,200' },
      { label: 'NUMERIC COLUMNS', value: '12' },
      { label: 'MISSING VALUES', value: '0' },
      { label: 'DUPLICATE ROWS', value: '0' },
    ],
    quality: { completeness: 100, missing: 0, duplicates: 0, fields: 15 },
    charts: [
      { title: 'Monthly Sales Trend', dataKey: 'revenue', data: [ { name: 'Jan', revenue: 45000 }, { name: 'Feb', revenue: 52000 }, { name: 'Mar', revenue: 48000 }, { name: 'Apr', revenue: 61000 } ] },
      { title: 'Sales by Region', dataKey: 'count', data: [ { name: 'NA', count: 8500 }, { name: 'EMEA', count: 4200 }, { name: 'APAC', count: 2100 }, { name: 'LATAM', count: 950 } ] },
      { title: 'Product Performance', dataKey: 'value', data: [ { name: 'Product X', value: 45 }, { name: 'Product Y', value: 35 }, { name: 'Product Z', value: 20 } ] },
      { title: 'Revenue by Product', dataKey: 'value', data: [ { name: 'Q1', value: 120 }, { name: 'Q2', value: 145 }, { name: 'Q3', value: 160 }, { name: 'Q4', value: 210 } ] }
    ],
    schema: [
      { col: 'order_id', type: 'string / id', status: 'Valid', statusMsg: 'Valid', sample: 'ORD-10492' },
      { col: 'region', type: 'categorical', status: 'Valid', statusMsg: 'Valid', sample: 'NA' },
      { col: 'revenue', type: 'numeric / float', status: 'Valid', statusMsg: 'Valid', sample: '450.50' },
      { col: 'date', type: 'datetime', status: 'Valid', statusMsg: 'Valid', sample: '2026-03-15' },
    ],
    insights: [
      "Region NA outperformed EMEA by 102% in total revenue for Q1.",
      "Product X shows highly stable growth, contributing to 45% of total sales volume.",
      "No missing values or duplicate rows were detected in the current dataset."
    ],
    previewColumns: ['#', 'order_id', 'region', 'revenue', 'date', 'status'],
    previewData: [
      { '#': 1, order_id: 'ORD-10492', region: 'NA', revenue: '$450.50', date: '2026-03-15', status: 'Delivered' },
      { '#': 2, order_id: 'ORD-10493', region: 'EMEA', revenue: '$120.00', date: '2026-03-16', status: 'Delivered' },
      { '#': 3, order_id: 'ORD-10494', region: 'APAC', revenue: '$2,100.00', date: '2026-03-16', status: 'Pending' },
      { '#': 4, order_id: 'ORD-10495', region: 'NA', revenue: '$85.00', date: '2026-03-17', status: 'Delivered' },
    ]
  }
};
