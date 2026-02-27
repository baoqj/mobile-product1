/**
 * Application Status Types and Flow Logic
 *
 * 应聘状态类型定义和状态流转逻辑
 */

/**
 * Application status enum
 * 应聘状态枚举
 *
 * Status flow:
 * submitted -> viewed -> shortlisted -> interviewed -> hired/rejected
 *                    └-> rejected
 *                              └-> rejected
 */
export type ApplicationStatus =
  | 'submitted'    // 已投递 - Candidate submitted application
  | 'viewed'       // 已被查看 - Recruiter has viewed the application
  | 'shortlisted'  // 已入选 - Candidate is shortlisted for consideration
  | 'interviewed'  // 已面试 - Candidate has been interviewed
  | 'hired'        // 已录用 - Candidate has been hired
  | 'rejected'     // 已拒绝 - Application has been rejected
  | 'withdrawn';   // 已撤回 - Candidate withdrew the application

/**
 * Status display configuration
 * 状态显示配置
 */
export interface StatusConfig {
  label: string;
  labelEn: string;
  labelFr: string;
  labelEs: string;
  labelZh: string;
  color: string;
  backgroundColor: string;
  icon: string;
  order: number;
}

export const APPLICATION_STATUS_CONFIG: Record<ApplicationStatus, StatusConfig> = {
  submitted: {
    label: 'Submitted',
    labelEn: 'Submitted',
    labelFr: 'Soumis',
    labelEs: 'Enviado',
    labelZh: '已投递',
    color: '#2196F3',
    backgroundColor: '#E3F2FD',
    icon: 'paper-plane-outline',
    order: 1,
  },
  viewed: {
    label: 'Viewed',
    labelEn: 'Viewed',
    labelFr: 'Consulté',
    labelEs: 'Visto',
    labelZh: '已　查看',
    color: '#9C27B0',
    backgroundColor: '#F3E5F5',
    icon: 'eye-outline',
    order: 2,
  },
  shortlisted: {
    label: 'Shortlisted',
    labelEn: 'Shortlisted',
    labelFr: 'Sélection',
    labelEs: 'Reserva',
    labelZh: '候选人',
    color: '#FF9800',
    backgroundColor: '#FFF3E0',
    icon: 'star-outline',
    order: 3,
  },
  interviewed: {
    label: 'Interviewed',
    labelEn: 'Interviewed',
    labelFr: 'Entretenu',
    labelEs: 'Entrevistado',
    labelZh: '已面试',
    color: '#00BCD4',
    backgroundColor: '#E0F7FA',
    icon: 'videocam-outline',
    order: 4,
  },
  hired: {
    label: 'Hired',
    labelEn: 'Hired',
    labelFr: 'Embauché',
    labelEs: 'Contratado',
    labelZh: '已录用',
    color: '#4CAF50',
    backgroundColor: '#E8F5E9',
    icon: 'checkmark-circle-outline',
    order: 5,
  },
  rejected: {
    label: 'Rejected',
    labelEn: 'Rejected',
    labelFr: 'Refusé',
    labelEs: 'Rechazado',
    labelZh: '已拒绝',
    color: '#F44336',
    backgroundColor: '#FFEBEE',
    icon: 'close-circle-outline',
    order: 6,
  },
  withdrawn: {
    label: 'Withdrawn',
    labelEn: 'Withdrawn',
    labelFr: 'Retiré',
    labelEs: 'Retirado',
    labelZh: '已撤回',
    color: '#9E9E9E',
    backgroundColor: '#F5F5F5',
    icon: 'arrow-undo-outline',
    order: 7,
  },
};

/**
 * Valid status transitions for Recruiter
 * Recruiter 可执行的状态转换
 */
export const RECRUITER_STATUS_TRANSITIONS: Record<ApplicationStatus, ApplicationStatus[]> = {
  submitted: ['viewed', 'shortlisted', 'interviewed', 'hired', 'rejected'],
  viewed: ['shortlisted', 'interviewed', 'hired', 'rejected'],
  shortlisted: ['interviewed', 'hired', 'rejected'],
  interviewed: ['shortlisted', 'hired', 'rejected'],
  hired: ['shortlisted', 'interviewed', 'rejected'],
  rejected: ['shortlisted', 'interviewed', 'hired'],
  withdrawn: [],
};

/**
 * Valid status transitions for Candidate
 * Candidate 可执行的状态转换 (只能撤回)
 */
export const CANDIDATE_STATUS_TRANSITIONS: Record<ApplicationStatus, ApplicationStatus[]> = {
  submitted: ['withdrawn'],
  viewed: ['withdrawn'],
  shortlisted: ['withdrawn'],
  interviewed: ['withdrawn'],
  hired: [],
  rejected: [],
  withdrawn: [],
};

/**
 * Check if a status transition is valid for a given role
 */
export function canTransitionStatus(
  currentStatus: ApplicationStatus,
  newStatus: ApplicationStatus,
  role: 'candidate' | 'recruiter'
): boolean {
  const transitions = role === 'recruiter'
    ? RECRUITER_STATUS_TRANSITIONS
    : CANDIDATE_STATUS_TRANSITIONS;

  return transitions[currentStatus]?.includes(newStatus) ?? false;
}

/**
 * Get available next statuses for a given role
 */
export function getAvailableTransitions(
  currentStatus: ApplicationStatus,
  role: 'candidate' | 'recruiter'
): ApplicationStatus[] {
  const transitions = role === 'recruiter'
    ? RECRUITER_STATUS_TRANSITIONS
    : CANDIDATE_STATUS_TRANSITIONS;

  return transitions[currentStatus] ?? [];
}

/**
 * Get status display label based on locale
 */
export function getStatusLabel(status: ApplicationStatus, locale: string = 'en'): string {
  const config = APPLICATION_STATUS_CONFIG[status];
  if (!config) {
    // Fallback for unknown status - capitalize the status string
    return status ? status.charAt(0).toUpperCase() + status.slice(1) : 'Unknown';
  }
  switch (locale) {
    case 'zh': return config.labelZh;
    case 'fr': return config.labelFr;
    case 'es': return config.labelEs;
    default: return config.labelEn;
  }
}

/**
 * Get status color
 */
export function getStatusColor(status: ApplicationStatus): string {
  return APPLICATION_STATUS_CONFIG[status]?.color ?? '#999999';
}

/**
 * Get status background color
 */
export function getStatusBackgroundColor(status: ApplicationStatus): string {
  return APPLICATION_STATUS_CONFIG[status]?.backgroundColor ?? '#F5F5F5';
}

