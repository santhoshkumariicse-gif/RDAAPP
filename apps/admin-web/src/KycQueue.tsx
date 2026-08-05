import React, { useState, useEffect } from 'react';

export const KycQueue = () => {
  const [kycs, setKycs] = useState<any[]>([]);

  // Mock fetch
  useEffect(() => {
    setKycs([
      { id: '1', driverName: 'Ravi Kumar', status: 'PENDING', submittedAt: '2026-08-05' }
    ]);
  }, []);

  return (
    <div style={{ padding: '24px' }}>
      <h2>Driver KYC Approval Queue</h2>
      <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '16px' }}>
        <thead>
          <tr style={{ backgroundColor: '#f4f4f4' }}>
            <th style={{ padding: '12px', textAlign: 'left' }}>Driver Name</th>
            <th style={{ padding: '12px', textAlign: 'left' }}>Date Submitted</th>
            <th style={{ padding: '12px', textAlign: 'left' }}>Status</th>
            <th style={{ padding: '12px', textAlign: 'left' }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {kycs.map(k => (
            <tr key={k.id} style={{ borderBottom: '1px solid #eee' }}>
              <td style={{ padding: '12px' }}>{k.driverName}</td>
              <td style={{ padding: '12px' }}>{k.submittedAt}</td>
              <td style={{ padding: '12px' }}><span style={{ color: 'orange', fontWeight: 'bold' }}>{k.status}</span></td>
              <td style={{ padding: '12px' }}>
                <button style={{ marginRight: '8px', padding: '6px 12px', backgroundColor: '#2e7d32', color: 'white', border: 'none', borderRadius: '4px' }}>Review Documents</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
