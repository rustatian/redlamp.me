import type { SessionUser } from '../shared/leetcode';
import type { RegisterGuard } from './useCodeDraft';
import { PracticeWorkspace } from './workspace/PracticeWorkspace';
import { ReviewSavedWork } from './workspace/ReviewSavedWork';
import { ContestProblemWorkspace, PolenoProblemWorkspace } from './workspace/StdioWorkspace';
import { understandingLabels } from './workspace/WorkspaceShared';

export { understandingLabels };

export type ProblemWorkspaceProps =
	| { mode: 'practice'; problemId: string; user: SessionUser; registerGuard: RegisterGuard }
	| { mode: 'contest'; contestId: string; position: number; user: SessionUser; registerGuard: RegisterGuard }
	| { mode: 'olympiad'; slug: string; user: SessionUser; registerGuard: RegisterGuard }
	| { mode: 'review'; problemId: string };

/** Unified problem workspace supporting practice, contest, olympiad (Poleno), and review modes. */
export function ProblemWorkspace(props: ProblemWorkspaceProps) {
	switch (props.mode) {
		case 'practice':
			return (
				<PracticeWorkspace
					key={props.problemId}
					problemId={props.problemId}
					user={props.user}
					registerGuard={props.registerGuard}
				/>
			);
		case 'contest':
			return (
				<ContestProblemWorkspace
					contestId={props.contestId}
					position={props.position}
					user={props.user}
					registerGuard={props.registerGuard}
				/>
			);
		case 'olympiad':
			return <PolenoProblemWorkspace slug={props.slug} user={props.user} registerGuard={props.registerGuard} />;
		case 'review':
			return <ReviewSavedWork problemId={props.problemId} />;
	}
}
