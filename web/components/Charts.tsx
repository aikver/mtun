"use client";
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Filler,
} from 'chart.js';
import { Doughnut, Line, Bar } from 'react-chartjs-2';
import React from 'react';

ChartJS.register(
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Filler
);

export function IssuesStatusChart({ data }: { data: { OPEN: number; IN_PROGRESS: number; RESOLVED: number } }) {
  const chartData = {
    labels: ['OPEN', 'IN_PROGRESS', 'RESOLVED'],
    datasets: [
      {
        label: 'Issues',
        data: [data.OPEN, data.IN_PROGRESS, data.RESOLVED],
        backgroundColor: ['#ef4444', '#f59e0b', '#10b981'],
      },
    ],
  };
  return <Doughnut key={`donut-${data.OPEN}-${data.IN_PROGRESS}-${data.RESOLVED}`} data={chartData} />;
}

export function MeetingsTrendChart({ series }: { series: { month: string; count: number }[] }) {
  const labels = series.map((s) => s.month);
  const values = series.map((s) => s.count);
  const data = {
    labels,
    datasets: [
      {
        label: 'Meetings',
        data: values,
        borderColor: getComputedStyle(document.body).getPropertyValue('--accent').trim() || '#0A66C2',
        backgroundColor: 'rgba(10,102,194,0.15)',
        tension: 0.3,
      },
    ],
  };
  const options = { responsive: true, plugins: { legend: { display: false } } } as const;
  return <Line key={`line-${labels.join('|')}-${values.join('|')}`} data={data} options={options} />;
}

export function BarChart({ labels, values, title }: { labels: string[]; values: number[]; title?: string }) {
  const data = {
    labels,
    datasets: [
      {
        label: title || 'Series',
        data: values,
        backgroundColor: getComputedStyle(document.body).getPropertyValue('--accent').trim() || '#0A66C2',
      },
    ],
  };
  const options = { responsive: true, plugins: { legend: { display: false } } } as const;
  return <Bar key={`bar-${labels.join('|')}-${values.join('|')}`} data={data} options={options} />;
}

export function AreaChart({ labels, values, title }: { labels: string[]; values: number[]; title?: string }) {
  const data = {
    labels,
    datasets: [
      {
        label: title || 'Series',
        data: values,
        borderColor: getComputedStyle(document.body).getPropertyValue('--accent').trim() || '#0A66C2',
        backgroundColor: 'rgba(10,102,194,0.15)',
        fill: true,
        tension: 0.3,
      },
    ],
  };
  const options = { responsive: true, plugins: { legend: { display: false } } } as const;
  return <Line key={`area-${labels.join('|')}-${values.join('|')}`} data={data} options={options} />;
}

export function DonutChart({ labels, values, colors }: { labels: string[]; values: number[]; colors?: string[] }) {
  const palette = colors || ['#0A66C2', '#f59e0b', '#10b981', '#ef4444', '#8b5cf6', '#06b6d4'];
  const data = {
    labels,
    datasets: [
      { data: values, backgroundColor: labels.map((_, i) => palette[i % palette.length]) },
    ],
  };
  return <Doughnut key={`donut-${labels.join('|')}-${values.join('|')}`} data={data} />;
}
