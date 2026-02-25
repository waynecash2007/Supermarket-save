
import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { PriceEntry } from '../types';

interface Props {
  data: PriceEntry[];
}

const PriceChart: React.FC<Props> = ({ data }) => {
  const chartData = data.map(item => ({
    name: item.source,
    price: item.price,
    type: item.type
  }));

  const getColor = (type: string) => {
    switch (type) {
      case 'Supermarket': return '#2563EB'; // blue-600
      case 'Convenience': return '#EA580C'; // orange-600
      case 'Retail/Home': return '#DB2777'; // pink-600
      default: return '#64748B';
    }
  };

  return (
    <div className="h-64 w-full mt-4">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 40 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
          <XAxis 
            dataKey="name" 
            angle={-30} 
            textAnchor="end" 
            interval={0} 
            height={60}
            style={{ fontSize: '11px', fontWeight: 600, fill: '#64748B' }}
          />
          <YAxis style={{ fontSize: '11px', fill: '#64748B' }} />
          <Tooltip 
            formatter={(value: number) => [`$${value.toFixed(1)}`, 'Price']}
            contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', fontWeight: 'bold' }}
          />
          <Bar dataKey="price" radius={[6, 6, 0, 0]} barSize={40}>
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={getColor(entry.type)} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default PriceChart;
