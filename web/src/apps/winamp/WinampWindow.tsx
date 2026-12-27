import { useWinamp } from '../../shell/WinampContext';
import { SpeakerIcon } from '../../shell/Icons';

export function WinampWindow({ open, onFitWindow }: { open: boolean; onFitWindow: () => void }) {
	const wa = useWinamp();
	const isMuted = wa.muted || wa.volume === 0;
	const statusGlyph = wa.status === 'playing' ? '▶' : wa.status === 'paused' ? '❚❚' : '■';

	return (
		<div className="wa-root">
			<audio ref={wa.audioRef} preload="none" />

			<div className="wa-shade-bar">
				<span className="wa-shade-time tabular">{wa.timeLabel}</span>
				<span className="wa-shade-title">{wa.marquee}</span>
				<div className="wa-shade-btns">
					<button
						type="button"
						className="wa-mini-btn"
						aria-label="Предыдущий трек (компактный режим)"
						title="Предыдущий трек"
						onClick={wa.prev}
					>
						⏮
					</button>
					<button
						type="button"
						className="wa-mini-btn"
						aria-label="Воспроизвести (компактный режим)"
						title="Воспроизвести"
						onClick={wa.play}
					>
						▶
					</button>
					<button
						type="button"
						className="wa-mini-btn"
						aria-label="Пауза (компактный режим)"
						title="Пауза"
						onClick={wa.pause}
					>
						❚❚
					</button>
					<button
						type="button"
						className="wa-mini-btn"
						aria-label="Стоп (компактный режим)"
						title="Стоп"
						onClick={wa.stop}
					>
						■
					</button>
					<button
						type="button"
						className="wa-mini-btn"
						aria-label="Следующий трек (компактный режим)"
						title="Следующий трек"
						onClick={wa.next}
					>
						⏭
					</button>
				</div>
			</div>

			<div className="wa-main-body">
				<div className="wa-deck">
					<div className="wa-top-grid">
						<div className="wa-lcd">
							<div className="wa-lcd-top">
								<span className="wa-status-glyph" data-state={wa.status} aria-hidden="true">
									{statusGlyph}
								</span>
								<button
									type="button"
									className="wa-time-btn tabular"
									title="Нажмите, чтобы переключить прошедшее / оставшееся время"
									aria-label="Время трека"
									onClick={wa.toggleRemainingTime}
								>
									{wa.timeLabel}
								</button>
							</div>
							{open && (
								<canvas
									ref={wa.visCanvasRef}
									className="wa-vis"
									width={112}
									height={28}
									aria-hidden="true"
								/>
							)}
						</div>

						<div className="wa-right-col">
							<div className="wa-marquee" data-playing={wa.status === 'playing' && !wa.loadError ? 'true' : 'false'}>
								<span className="wa-marquee-text">{wa.marquee}</span>
							</div>

							<div className="wa-meta-row">
								<img
									className="wa-cover"
									width={24}
									height={24}
									alt=""
									src={wa.currentTrack.cover}
								/>
								<span className="wa-lcd-pill tabular">{wa.currentTrack.bitrate}</span>
								<span className="wa-unit">kbps</span>
								<span className="wa-lcd-pill tabular">{wa.currentTrack.sampleRate}</span>
								<span className="wa-unit">kHz</span>
								<span className="wa-channel">MONO</span>
								<span className="wa-channel wa-channel-on">STEREO</span>
							</div>

							<div className="wa-sliders-row">
								<button
									type="button"
									className="wa-tiny-btn"
									data-muted={String(isMuted)}
									aria-label={wa.muted ? 'Включить звук' : 'Отключить звук'}
									title="Звук"
									onClick={wa.toggleMute}
								>
									<SpeakerIcon muted={isMuted} />
								</button>

								<input
									type="range"
									className="wa-slider wa-vol-slider"
									min={0}
									max={100}
									value={Math.round(wa.volume * 100)}
									aria-label="Громкость"
									title="Громкость"
									onChange={event => wa.setVolume(Number(event.currentTarget.value) / 100)}
								/>

								<input
									type="range"
									className="wa-slider wa-bal-slider"
									min={-100}
									max={100}
									value={Math.round(wa.balance * 100)}
									aria-label="Баланс"
									title="Баланс (Л / П)"
									onChange={event => wa.setBalance(Number(event.currentTarget.value) / 100)}
								/>

								<button
									type="button"
									className="wa-pill-btn"
									aria-label="Плейлист"
									aria-pressed={wa.playlistOpen ? 'true' : 'false'}
									title="Показать или скрыть плейлист"
									onClick={() => {
										wa.togglePlaylist();
										onFitWindow();
									}}
								>
									PL
								</button>
							</div>
						</div>
					</div>

					<div className="wa-seek-row">
						<input
							type="range"
							className="wa-seek"
							min={0}
							max={1000}
							step={1}
							value={wa.seekValue}
							aria-label="Позиция в мелодии"
							onPointerDown={wa.beginSeek}
							onPointerUp={wa.endSeek}
							onPointerCancel={wa.endSeek}
							onChange={event => wa.seekTo(Number(event.currentTarget.value))}
						/>
					</div>

					<div className="wa-controls-row">
						<div className="wa-transport">
							<button
								type="button"
								className="wa-tbtn"
								aria-label="Предыдущий трек"
								title="Предыдущий трек"
								onClick={wa.prev}
							>
								⏮
							</button>
							<button
								type="button"
								className="wa-tbtn"
								aria-label="Воспроизвести"
								title="Воспроизвести"
								data-active={wa.status === 'playing' ? 'true' : 'false'}
								onClick={wa.play}
							>
								▶
							</button>
							<button
								type="button"
								className="wa-tbtn"
								aria-label="Пауза"
								title="Пауза"
								data-active={wa.status === 'paused' ? 'true' : 'false'}
								onClick={wa.pause}
							>
								❚❚
							</button>
							<button
								type="button"
								className="wa-tbtn"
								aria-label="Стоп"
								title="Стоп"
								onClick={wa.stop}
							>
								■
							</button>
							<button
								type="button"
								className="wa-tbtn"
								aria-label="Следующий трек"
								title="Следующий трек"
								onClick={wa.next}
							>
								⏭
							</button>
						</div>

						<div className="wa-modes">
							<button
								type="button"
								className="wa-mode-btn"
								aria-label="Перемешать"
								aria-pressed={wa.shuffle ? 'true' : 'false'}
								title="Перемешать"
								onClick={wa.toggleShuffle}
							>
								<span className="wa-led" aria-hidden="true" />
								<span>SHUFFLE</span>
							</button>
							<button
								type="button"
								className="wa-mode-btn"
								aria-label="Повтор"
								aria-pressed={wa.repeat ? 'true' : 'false'}
								title="Повтор"
								onClick={wa.toggleRepeat}
							>
								<span className="wa-led" aria-hidden="true" />
								<span>REPEAT</span>
							</button>
						</div>
					</div>
				</div>
			</div>

			<div className="wa-playlist" hidden={!wa.playlistOpen || wa.shade}>
				<div className="wa-pl-header">
					<span className="wa-gold-bar" />
					<span className="wa-pl-title">WINAMP PLAYLIST</span>
					<span className="wa-gold-bar" />
				</div>
				<div className="wa-pl-list" role="listbox" aria-label="Плейлист">
					{wa.tracks.map((track, idx) => (
						<button
							key={track.id}
							type="button"
							className="wa-pl-item"
							role="option"
							aria-selected={idx === wa.index ? 'true' : 'false'}
							data-track-index={String(idx)}
							onClick={() => { void wa.playTrack(idx); }}
						>
							<span className="wa-pl-name">{idx + 1}. {track.artist} - {track.title}</span>
							<span className="wa-pl-dur tabular">{track.durationLabel}</span>
						</button>
					))}
				</div>
				<div className="wa-pl-footer tabular">
					<span className="wa-pl-meta">{wa.playlistMeta}</span>
					<span className="wa-pl-clock">{wa.playlistClock}</span>
				</div>
			</div>
		</div>
	);
}
