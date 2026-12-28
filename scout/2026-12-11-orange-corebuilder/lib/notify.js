// Push to the owner's phone through ntfy. Set NTFY_TOPIC on the server; the phone subscribes to the same topic.
async function notify(title, message, tags, actions) {
  const topic = process.env.NTFY_TOPIC;
  if (!topic) return false;
  try {
    const r = await fetch((process.env.NTFY_HOST || 'https://ntfy.sh') + '/' + topic, {
      method: 'POST',
      headers: { Title: title, Tags: tags || 'robot', Priority: 'high', ...(actions ? { Actions: actions } : {}) },
      body: message
    });
    return r.ok;
  } catch {
    return false;
  }
}

// Called after every agent step. Sends each alert once per job.
async function announce(job) {
  job.sent = job.sent || {};
  if (job.stage === 'waiting_repo' && job.cmd && !job.sent.cmd) {
    job.sent.cmd = await notify(
      'Core Builder needs a repo: ' + job.name,
      `Run on the ${job.cmd.phone} phone, ${job.cmd.env}:\n\ncd ~ && ${job.cmd.command}\n\nSAVE THIS: ${job.url}`,
      'hammer'
    );
  }
  if (job.agent === 'scores' && !job.sent.core) job.sent.core = await notify('Core built: ' + job.name, `Playable now at ${job.url}\nScores Agent is working on it.`, 'video_game');
  if (job.agent === 'complete' && !job.sent.done) job.sent.done = await notify('Line complete: ' + job.name, `All three agents finished.\n${job.url}`, 'trophy');
  if (job.stage === 'failed' && job.sent.failed !== job.error) {
    if (await notify('Agent failed: ' + (job.name || job.id), job.error || 'unknown error', 'warning')) job.sent.failed = job.error;
  }
}

module.exports = { notify, announce };
