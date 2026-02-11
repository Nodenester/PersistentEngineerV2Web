/**
 * Shared message template engine used by cron jobs, triggers, and webhooks.
 *
 * Supported variables:
 *   {date}, {time}, {datetime}, {agent_name}, {agent_id},
 *   {event_type}, {old_state}, {new_state}, {error_message},
 *   {task}, {job_name}, {schedule}, {run_count}
 */
export function renderTemplate(
  template: string,
  context: Record<string, string>
): string {
  const now = new Date()
  const defaults: Record<string, string> = {
    date: now.toISOString().split('T')[0],
    time: now.toTimeString().split(' ')[0],
    datetime: now.toISOString(),
  }

  const merged = { ...defaults, ...context }
  return template.replace(/\{(\w+)\}/g, (_, key) => merged[key] ?? '')
}
