import React, { useState, useMemo } from 'react';
import { Search, Download } from 'lucide-react';

export default function DatasetPreview({ datasetName = "dataset.csv", data = [], columns = [] }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const rowsPerPage = 4;

  const filteredData = useMemo(() => {
    if (!searchQuery.trim()) return data;
    const lowerQuery = searchQuery.toLowerCase();
    return data.filter(row => 
      Object.values(row).some(val => 
        String(val).toLowerCase().includes(lowerQuery)
      )
    );
  }, [searchQuery, data]);

  const totalPages = Math.max(1, Math.ceil(filteredData.length / rowsPerPage));
  const currentData = filteredData.slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage);

  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
    setCurrentPage(1);
  };

  const handleExportCSV = () => {
    if (filteredData.length === 0) return;
    const headers = Object.keys(filteredData[0]).join(',');
    const csvRows = filteredData.map(row => {
      return Object.values(row).map(val => {
        const str = String(val);
        if (str.includes(',') || str.includes('"')) {
          return `"${str.replace(/"/g, '""')}"`;
        }
        return str;
      }).join(',');
    });

    const csvContent = [headers, ...csvRows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    
    const baseName = datasetName.replace('.csv', '');
    const fileName = searchQuery.trim() ? `${baseName}_filtered.csv` : datasetName;

    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', fileName);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="bg-card border rounded-xl shadow-card overflow-hidden">
      <div className="p-4 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-surface/50">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={14} />
          <input 
            type="text" 
            value={searchQuery}
            onChange={handleSearchChange}
            placeholder="Search records..." 
            className="w-full sm:w-64 pl-8 pr-3 py-1.5 bg-card border rounded-md text-xs transition-all focus:border-primary outline-none"
          />
        </div>
        <button 
          onClick={handleExportCSV}
          className="flex items-center gap-1.5 px-3 py-1.5 border rounded-md bg-card text-xs font-semibold text-foreground-secondary hover:text-foreground hover:bg-surface transition-colors"
        >
          <Download size={14} /> Export CSV
        </button>
      </div>
      <div className="overflow-x-auto min-h-[150px]">
        {filteredData.length === 0 ? (
          <div className="flex items-center justify-center h-32 text-sm text-muted-foreground">
            No matching records found.
          </div>
        ) : (
          <table className="w-full text-xs text-left">
            <thead className="bg-background text-muted-foreground font-bold uppercase tracking-wider border-b">
              <tr>
                {columns.map(col => (
                  <th key={col} className={`px-4 py-2.5 ${col === '#' ? 'w-12 text-center border-r' : ''}`}>{col}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {currentData.map((row, i) => (
                <tr key={i} className="hover:bg-surface/50 transition-colors">
                  {columns.map(col => {
                    if (col === '#') return <td key={col} className="px-4 py-2.5 text-center text-muted-foreground border-r bg-surface/30">{row[col]}</td>;
                    if (col === 'status') {
                       return (
                         <td key={col} className="px-4 py-2.5">
                           <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                             row[col] === 'Active' || row[col] === 'Delivered' ? 'bg-success/10 text-success' : 
                             row[col] === 'At Risk' || row[col] === 'Pending' ? 'bg-warning/10 text-warning' : 
                             'bg-destructive/10 text-destructive'
                           }`}>
                             {row[col]}
                           </span>
                         </td>
                       );
                    }
                    return <td key={col} className={`px-4 py-2.5 ${col.includes('id') ? 'font-mono text-foreground font-medium' : 'text-muted-foreground'}`}>{row[col]}</td>;
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <div className="p-3 bg-surface/50 text-[11px] font-medium text-muted-foreground flex justify-between items-center border-t">
        <span>
          Showing {filteredData.length === 0 ? 0 : (currentPage - 1) * rowsPerPage + 1}-
          {Math.min(currentPage * rowsPerPage, filteredData.length)} of {filteredData.length} records
        </span>
        <div className="flex gap-1">
          <button 
            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            className="px-3 py-1.5 border rounded bg-card hover:bg-background disabled:opacity-50 transition-colors"
          >
            Prev
          </button>
          <button 
            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
            disabled={currentPage === totalPages}
            className="px-3 py-1.5 border rounded bg-card hover:bg-background disabled:opacity-50 transition-colors text-foreground"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
