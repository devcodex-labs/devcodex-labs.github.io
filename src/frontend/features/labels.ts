const labels: Record<string, [string,string]> = {
  released: ['Released','已发布'],
  preview: ['Preview','预览'],
  'in-development': ['In development','开发中'],
  planned: ['Planned','已规划'],
  experimental: ['Experimental','实验阶段'],
  archived: ['Archived','已归档'],
  'open-source': ['Open source','开源'],
  proprietary: ['Proprietary','专有许可'],
  unknown: ['Unverified','待核验'],
  'source-available': ['Source available','源码可阅'],
  'public-package': ['Public package','公开软件包'],
  source: ['Source','源码'],
  internal: ['Internal','内部使用'],
  unavailable: ['Unavailable','未提供'],
  dependency: ['Dependency','依赖'],
  integration: ['Integration','集成'],
  conceptual: ['Conceptual relationship','概念关联'],
}
export function factLabel(value: string, zh: boolean) {
  return labels[value]?.[zh ? 1 : 0] ?? value
}
