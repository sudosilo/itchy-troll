// Stop feature. Before any agent pushes to GitHub, the job pauses and waits for the owner.
// Nothing is pushed unless Approve is pressed. No answer in GATE_HOURS (default 24) means the job stops untouched.
const crypto = require('crypto');
const { notify } = require('./notify');

const HOURS = () => Number(process.env.GATE_HOURS || 24);
const base = () => {
  const d = process.env.PUBLIC_URL || process.env.RAILWAY_PUBLIC_DOMAIN || '';
  return d ? (d.startsWith('http') ? d : 'https://' + d) : '';
};

// Returns true when the agent may push now. Otherwise parks the job and returns false.
async function mayPush(job, agentName, save, log) {
  job.approved = job.approved || {};
  if (job.approved[agentName]) return true;
  if (job.stage === 'awaiting_approval') return false;
  job.gateToken = crypto.randomBytes(12).toString('hex');
  job.gateAgent = agentName;
  job.gateSince = Date.now();
  job.stage = 'awaiting_approval';
  log(`${agentName} finished its work and is waiting for approval before pushing`);
  save();
  const b = base();
  const q = `?id=${job.id}&t=${job.gateToken}`;
  const actions = b ? `http, Approve, ${b}/approve${q}, method=POST, clear=true; http, Stop, ${b}/stop${q}, method=POST, clear=true` : null;
  await notify(`Approve push: ${job.name}`, `${agentName} is ready to push to ${job.name}. Approve to push, Stop to end the job with nothing pushed.`, 'raised_hand', actions);
  return false;
}

function approve(job, token) {
  if (!job || job.stage !== 'awaiting_approval' || token !== job.gateToken) return false;
  job.approved = job.approved || {};
  job.approved[job.gateAgent] = true;
  job.stage = 'pushing';
  delete job.gateToken;
  job.log.push(new Date().toISOString().slice(11, 19) + ' approved by owner');
  return true;
}

function stop(job, reason) {
  if (!job || ['stopped', 'done'].includes(job.stage)) return false;
  job.stage = 'stopped';
  delete job.html;
  delete job.gateToken;
  job.log.push(new Date().toISOString().slice(11, 19) + ' stopped: ' + reason + ', nothing more pushed');
  return true;
}

// Called each tick: jobs left unanswered too long stop on their own.
function expire(jobs) {
  let n = 0;
  for (const j of jobs) {
    if (j.stage === 'awaiting_approval' && Date.now() - j.gateSince > HOURS() * 3600e3) n += stop(j, 'no approval in time') ? 1 : 0;
  }
  return n;
}

module.exports = { mayPush, approve, stop, expire };
