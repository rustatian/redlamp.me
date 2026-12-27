import type { TestCase, TestSpec } from '../shared/leetcode';
import { api } from './api';
import { diagnosticText, type Diagnostic, type RunResult } from './pythonText';

export { diagnosticText, type Diagnostic, type RunResult } from './pythonText';

export type PythonMode = 'call' | 'stdio';
export type RunSpec = TestSpec & { checker?: string };

interface RawDiagnostic {
	line: number;
	column: number;
	code: string | null;
	message: string;
}

// Sorted Python 3.14 keywords, soft keywords, built-in names, and LeetCode prelude names.
const PYTHON_WORDS: readonly string[] = [
	'AbstractSet', 'Annotated', 'Any', 'AnyStr', 'ArithmeticError', 'AssertionError', 'AsyncContextManager',
	'AsyncGenerator', 'AsyncIterable', 'AsyncIterator', 'AttributeError', 'Awaitable', 'BaseException',
	'BaseExceptionGroup', 'BinaryIO', 'BlockingIOError', 'BrokenPipeError', 'BufferError', 'ByteString',
	'BytesWarning', 'Callable', 'ChainMap', 'ChildProcessError', 'ClassVar', 'Collection', 'Concatenate',
	'ConnectionAbortedError', 'ConnectionError', 'ConnectionRefusedError', 'ConnectionResetError', 'Container',
	'ContextManager', 'Coroutine', 'Counter', 'DefaultDict', 'DeprecationWarning', 'Deque', 'Dict', 'EOFError',
	'Ellipsis', 'EncodingWarning', 'EnvironmentError', 'Exception', 'ExceptionGroup', 'False', 'FileExistsError',
	'FileNotFoundError', 'Final', 'FloatingPointError', 'ForwardRef', 'FrozenSet', 'FutureWarning', 'Generator',
	'GeneratorExit', 'Generic', 'Hashable', 'IO', 'IOError', 'ImportError', 'ImportWarning', 'IndentationError',
	'IndexError', 'InterruptedError', 'IsADirectoryError', 'ItemsView', 'Iterable', 'Iterator', 'KeyError',
	'KeyboardInterrupt', 'KeysView', 'List', 'Literal', 'LiteralString', 'LookupError', 'Mapping', 'MappingView',
	'Match', 'MemoryError', 'ModuleNotFoundError', 'MutableMapping', 'MutableSequence', 'MutableSet', 'NameError',
	'NamedTuple', 'Never', 'NewType', 'NoDefault', 'NoReturn', 'None', 'NotADirectoryError', 'NotImplemented',
	'NotImplementedError', 'NotRequired', 'OSError', 'Optional', 'OrderedDict', 'OverflowError', 'ParamSpec',
	'ParamSpecArgs', 'ParamSpecKwargs', 'Pattern', 'PendingDeprecationWarning', 'PermissionError',
	'ProcessLookupError', 'Protocol', 'PythonFinalizationError', 'ReadOnly', 'RecursionError', 'ReferenceError',
	'Required', 'ResourceWarning', 'Reversible', 'RuntimeError', 'RuntimeWarning', 'Self', 'Sequence', 'Set',
	'Sized', 'StopAsyncIteration', 'StopIteration', 'SupportsAbs', 'SupportsBytes', 'SupportsComplex',
	'SupportsFloat', 'SupportsIndex', 'SupportsInt', 'SupportsRound', 'SyntaxError', 'SyntaxWarning', 'SystemError',
	'SystemExit', 'TYPE_CHECKING', 'TabError', 'Text', 'TextIO', 'TimeoutError', 'True', 'Tuple', 'Type',
	'TypeAlias', 'TypeAliasType', 'TypeError', 'TypeGuard', 'TypeIs', 'TypeVar', 'TypeVarTuple', 'TypedDict',
	'UnboundLocalError', 'UnicodeDecodeError', 'UnicodeEncodeError', 'UnicodeError', 'UnicodeTranslateError',
	'UnicodeWarning', 'Union', 'Unpack', 'UserWarning', 'ValueError', 'ValuesView', 'Warning',
	'ZeroDivisionError', 'abs', 'aiter', 'all', 'and', 'anext', 'any', 'as', 'ascii', 'assert', 'assert_never',
	'assert_type', 'async', 'await', 'bin', 'bisect', 'bool', 'break', 'breakpoint', 'bytearray', 'bytes',
	'callable', 'case', 'cast', 'chr', 'class', 'classmethod', 'clear_overloads', 'collections', 'compile',
	'complex', 'continue', 'copyright', 'credits', 'dataclass_transform', 'def', 'del', 'delattr', 'dict', 'dir',
	'divmod', 'elif', 'else', 'enumerate', 'eval', 'evaluate_forward_ref', 'except', 'exec', 'exit', 'filter',
	'final', 'finally', 'float', 'for', 'format', 'from', 'frozenset', 'functools', 'get_args', 'get_origin',
	'get_overloads', 'get_protocol_members', 'get_type_hints', 'getattr', 'global', 'globals', 'hasattr', 'hash',
	'heapq', 'help', 'hex', 'id', 'if', 'import', 'in', 'input', 'int', 'is', 'is_protocol', 'is_typeddict',
	'isinstance', 'issubclass', 'iter', 'itertools', 'lambda', 'len', 'license', 'list', 'locals', 'map', 'match',
	'math', 'max', 'memoryview', 'min', 'next', 'no_type_check', 'no_type_check_decorator', 'nonlocal', 'not',
	'object', 'oct', 'open', 'or', 'ord', 'overload', 'override', 'pass', 'pow', 'print', 'property', 'quit',
	'raise', 'range', 'repr', 'return', 'reveal_type', 'reversed', 'round', 'runtime_checkable', 'set', 'setattr',
	'slice', 'sorted', 'staticmethod', 'str', 'string', 'sum', 'super', 'try', 'tuple', 'type', 'vars', 'while',
	'with', 'yield', 'zip',
];

export function pythonWords(): readonly string[] {
	return PYTHON_WORDS;
}

export async function checkCode(code: string, mode: PythonMode = 'call', signal?: AbortSignal): Promise<Diagnostic[]> {
	const value = await api<{ diagnostics: RawDiagnostic[] }>('/python/lint', {
		method: 'POST',
		body: JSON.stringify({ code, mode }),
		...(signal ? { signal } : {}),
	});
	return value.diagnostics.map(item => ({
		line: item.line,
		column: item.column,
		code: item.code,
		message: diagnosticText(item.line, item.code, item.message),
	}));
}

export async function formatCode(code: string, signal?: AbortSignal): Promise<string> {
	const value = await api<{ code: string | null; line: number | null }>('/python/format', {
		method: 'POST',
		body: JSON.stringify({ code }),
		...(signal ? { signal } : {}),
	});
	if (value.code == null) {
		throw new Error(value.line != null ? `Не удалось отформатировать: ошибка в строке ${value.line}.` : 'Не удалось отформатировать код.');
	}
	return value.code;
}

// The line is 1-based and the column is 0-based, as in Jedi.
export async function completeCode(code: string, line: number, column: number, mode: PythonMode = 'call', signal?: AbortSignal): Promise<string[]> {
	const value = await api<{ names: string[] }>('/python/complete', {
		method: 'POST',
		body: JSON.stringify({ code, line, column, mode }),
		...(signal ? { signal } : {}),
	});
	return value.names;
}

// The run stops when onResult returns true or the signal aborts.
export async function runTests(
	code: string,
	spec: RunSpec,
	tests: TestCase[],
	onResult: (result: RunResult) => boolean | void,
	seconds = 2,
	signal?: AbortSignal,
): Promise<void> {
	if (tests.length === 0 || signal?.aborted) return;
	let results: RunResult[];
	try {
		const response = await api<{ results: RunResult[] }>('/python/run', {
			method: 'POST',
			body: JSON.stringify({
				code,
				spec,
				inputs: tests.map(({ input, expected }) => ({ input, expected })),
				timeoutSec: seconds,
			}),
			...(signal ? { signal } : {}),
		});
		results = response.results;
	} catch (error) {
		if (signal?.aborted) return;
		throw error;
	}
	for (const result of results) {
		if (signal?.aborted) return;
		if (onResult(result)) return;
	}
}
