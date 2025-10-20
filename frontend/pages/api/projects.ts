import type { NextApiRequest, NextApiResponse } from 'next';

interface Project {
  key: string;
  title: string;
  status: 'Done' | 'In Progress' | 'To Do' | 'In Review';
}

const mockTickets: Project[] = [
  { key: 'METOP-342', title: 'Training and Unassigned Resource Log Hours', status: 'Done' },
  { key: 'QK-37', title: 'QA-KeeperSecurity', status: 'In Progress' },
  { key: 'LF-158', title: 'DEV-SentinelOne', status: 'To Do' },

];

export default function handler(
  req: NextApiRequest,
  res: NextApiResponse<Project[]>
) {
  // Simulate a slight delay
  setTimeout(() => {
    res.status(200).json(mockTickets);
  }, 300);
}