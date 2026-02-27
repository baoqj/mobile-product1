export interface Company {
  id: string;
  name: string;
  logo?: string;
  description?: string;
}

export interface Job {
  id: string;
  title: string;
  description: string;
  company?: Company;
  location: string; // 加拿大城市：Toronto, Vancouver, Montreal, Calgary, Ottawa, Edmonton, etc.

  // Salary fields
  salary: string;
  salaryRange?: string;
  salaryMin?: number;
  salaryMax?: number;
  salaryCurrency?: string; // USD, EUR, etc.
  salaryPeriod?: string; // yearly, monthly, hourly

  // Employment type
  jobType: 'Onsite' | 'Hybrid' | 'Remote'; // 工作地点类型
  type?: string; // full-time, part-time, contract, internship, freelance
  status?: string; // draft, published, closed, expired

  // Skills
  requiredSkills?: string[];
  personalSkills?: string[]; // Soft skills

  // Job details
  responsibilities?: string[];
  requirements?: string[] | Array<{ skill: string; level: string }>;
  benefits?: string[];

  // Video fields
  videoUrl: string; // R2 视频 URL
  thumbnailUrl: string; // R2 缩略图 URL
  aspectRatio?: string; // e.g., "16:9", "9:16"
  videoDuration?: number; // Duration in seconds
  videoViews?: number;

  // Video category for filtering
  videoCategory?: 'recruiter' | 'candidate'; // recruiter = job offer, candidate = video resume
  videoType?: 'job_offer' | 'video_resume' | 'recruiter_content' | 'candidate_content';
  ownerRole?: 'recruiter' | 'candidate'; // Who posted this content
  tags?: string[]; // Content tags for discovery

  // Timestamps
  createdAt?: string;
  updatedAt?: string;
  expiresAt?: string;
}

export interface JobsResponse {
  data: Job[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

export interface JobFilters {
  searchQuery?: string;
  location?: string; // 加拿大城市
  salary?: string;
  jobType?: 'Onsite' | 'Hybrid' | 'Remote' | ''; // 工作类型
  videoType?: 'all' | 'job_offer' | 'recruiter_content' | 'candidate_content'; // Video content type filter
  ownerRole?: 'all' | 'recruiter' | 'candidate'; // Filter by who posted
  tags?: string[]; // Filter by tags
}

