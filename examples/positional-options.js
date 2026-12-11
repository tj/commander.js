#!/usr/bin/env node

import { Command } from 'commander';
const program = new Command();

program.enablePositionalOptions().option('-p, --progress');

program.command('upload <file>').action((file, options) => {
  if (program.opts().progress) console.log('Starting upload...');
  console.log(`Uploading ${file} to port ${options.port}`);
  if (program.opts().progress) console.log('Finished upload');
});

program.parse();

// Try the following:
//    node positional-options.js upload test.js
//    node positional-options.js -p upload test.js
//    node positional-options.js upload -p test.js
