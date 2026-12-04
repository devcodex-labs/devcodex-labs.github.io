// Deliver shutdown through IPC so the CLI can stop its own worker on Windows.
process.on('message', message => {
  if (message === 'shutdown') process.emit('SIGTERM')
})
await import('../node_modules/vextjs/dist/cli/index.js')
