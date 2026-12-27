import { randomBytes, scrypt } from 'node:crypto';

export const SCRYPT_N = 16384;
export const SCRYPT_R = 8;
export const SCRYPT_P = 1;
export const SCRYPT_KEY_LEN = 32;
export const SCRYPT_SALT_LEN = 16;

export function isValidUsername(value: string): boolean {
	if (value.length < 3 || value.length > 40) return false;
	for (let i = 0; i < value.length; i++) {
		const c = value.charCodeAt(i);
		const upper = c >= 65 && c <= 90;
		const lower = c >= 97 && c <= 122;
		const digit = c >= 48 && c <= 57;
		const symbol = c === 46 || c === 95 || c === 45;
		if (!upper && !lower && !digit && !symbol) return false;
	}
	return true;
}

export function deriveScryptHex(password: string, saltHex: string): Promise<string> {
	return new Promise((resolve, reject) => {
		scrypt(
			password,
			Buffer.from(saltHex, 'hex'),
			SCRYPT_KEY_LEN,
			{ N: SCRYPT_N, r: SCRYPT_R, p: SCRYPT_P },
			(err, derivedKey) => {
				if (err) reject(err);
				else resolve(derivedKey.toString('hex'));
			},
		);
	});
}

export async function hashPasswordScrypt(password: string): Promise<string> {
	const saltHex = randomBytes(SCRYPT_SALT_LEN).toString('hex');
	const keyHex = await deriveScryptHex(password, saltHex);
	return `scrypt$${saltHex}$${keyHex}`;
}

export async function generateAccounts(
	usernames: readonly string[],
): Promise<{ secret: string; passwords: [string, string] }> {
	const invalidMsg = 'supply two distinct usernames with 3-40 letters, digits, dots, dashes, or underscores';
	if (usernames.length !== 2) {
		throw new Error(invalidMsg);
	}
	const trimmed = usernames.map(u => u.trim());
	if (!isValidUsername(trimmed[0]) || !isValidUsername(trimmed[1]) || trimmed[0] === trimmed[1]) {
		throw new Error(invalidMsg);
	}
	const passwords: [string, string] = [
		randomBytes(18).toString('base64url'),
		randomBytes(18).toString('base64url'),
	];
	const [parentHash, studentHash] = await Promise.all([
		hashPasswordScrypt(passwords[0]),
		hashPasswordScrypt(passwords[1]),
	]);
	const secret = JSON.stringify({
		parent: { username: trimmed[0], passwordHash: parentHash },
		student: { username: trimmed[1], passwordHash: studentHash },
	});
	return { secret, passwords };
}
