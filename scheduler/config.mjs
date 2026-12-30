/**
 * Everything the scheduler has to know about the refresh cycle. It keeps no copy of the
 * workflow itself: it runs these npm commands and this skill as they are at that moment.
 *
 * If you rename a command or the skill, add a data file that must be published, or make
 * a step much longer, change it here.
 */
const MINUTE = 60_000, HOUR = 60 * MINUTE;

export const config = {
  port: 4400,

  // What it runs. The page never adds anything to these.
  commands: {
    refresh: 'npm run refresh',
    apply: 'npm run apply',
    report: 'npm run report',
    test: 'npm test',
    auth: 'claude auth status',
    // Auto mode, as when the cycle is run by hand; anything that would ask is refused.
    agents: 'claude -p --output-format stream-json --verbose --permission-mode auto --permission-prompts none --settings scheduler/claude-settings.json',
  },
  skill: 'refresh-events',

  // The only paths a publish ever commits.
  publishPaths: ['data/events.json', 'data/feeds/organisers.json', 'data/feeds/run-history.json', 'data/review'],

  limits: { script: 5 * HOUR, agents: 90 * MINUTE, checks: 20 * MINUTE, deploy: 40 * MINUTE },

  coverHours: 12,           // a scheduled time this soon after a run started by hand, or late, is skipped
  lateAfter: 1 * HOUR,      // a run starting later than this after its time counts as late

  // Past these, a run is held for a look instead of being publishable straight away.
  rules: { removedHand: 5, shownDrop: 0.10 },
};
