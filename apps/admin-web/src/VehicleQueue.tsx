import React, { useState, useEffect } from 'react';

export const VehicleQueue = () => {
  const [vehicles, setVehicles] = useState<any[]>([]);

  // Mock fetch
  useEffect(() => {
    setVehicles([
      { id: 'v1', regNum: 'TN-01-AB-1234', driverName: 'Ravi Kumar', type: 'Mini Truck', status: 'PENDING_APPROVAL' }
    ]);
  }, []);

  return (
    <div style={{ padding: '24px' }}>
      <h2>Vehicle Approval Queue</h2>
      <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '16px' }}>
        <thead>
          <tr style={{ backgroundColor: '#f4f4f4' }}>
            <th style={{ padding: '12px', textAlign: 'left' }}>Registration No.</th>
            <th style={{ padding: '12px', textAlign: 'left' }}>Driver Name</th>
            <th style={{ padding: '12px', textAlign: 'left' }}>Vehicle Type</th>
            <th style={{ padding: '12px', textAlign: 'left' }}>Status</th>
            <th style={{ padding: '12px', textAlign: 'left' }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {vehicles.map(v => (
            <tr key={v.id} style={{ borderBottom: '1px solid #eee' }}>
              <td style={{ padding: '12px' }}>{v.regNum}</td>
              <td style={{ padding: '12px' }}>{v.driverName}</td>
              <td style={{ padding: '12px' }}>{v.type}</td>
              <td style={{ padding: '12px' }}><span style={{ color: 'orange', fontWeight: 'bold' }}>{v.status}</span></td>
              <td style={{ padding: '12px' }}>
                <button style={{ padding: '6px 12px', backgroundColor: '#0B4A6F', color: 'white', border: 'none', borderRadius: '4px' }}>Review Docs</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
