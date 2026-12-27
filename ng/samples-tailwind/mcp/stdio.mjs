#!/usr/bin/env node
import { serveStdio } from '@modelcontextprotocol/server/stdio';
import { fixtureAccess, inventoryServer } from './server.mjs';

serveStdio(() => inventoryServer(process.argv.includes('--single') ? 'single' : 'hosted', fixtureAccess));
