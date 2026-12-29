#!/usr/bin/env node
import { serveStdio } from '@modelcontextprotocol/server/stdio';
import { localAccess, practicesServer } from './server.mjs';

serveStdio(() => practicesServer(process.argv.includes('--single') ? 'single' : 'hosted', localAccess));
