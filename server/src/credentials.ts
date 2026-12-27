import { closeSync, openSync, writeSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Role } from '../../shared/leetcode.ts';
import { generateAccounts } from './password.ts';

async function runCli(): Promise<void> {
	const usernames = process.argv.slice(2);
	const { secret, passwords } = await generateAccounts(usernames);
	const roles: readonly Role[] = ['parent', 'student'];
	const ttyFd = openSync('/dev/tty', 'w');
	try {
		for (let i = 0; i < roles.length; i++) {
			writeSync(ttyFd, `${roles[i]}: ${usernames[i].trim()}\nPassword: ${passwords[i]}\n`);
		}
		writeSync(ttyFd, 'Save these passwords in your password manager.\n');
	} finally {
		closeSync(ttyFd);
	}
	process.stdout.write(`${secret}\n`);
}

const isEntrypoint = process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isEntrypoint) {
	runCli().catch(err => {
		console.error(err instanceof Error ? err.message : String(err));
		process.exit(1);
	});
}
