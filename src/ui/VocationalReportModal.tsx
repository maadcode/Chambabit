import { useMemo, useRef, useState, type FormEvent } from 'react';
import { toPng } from 'html-to-image';
import {
  Award,
  Bot,
  Check,
  Copy,
  Download,
  ExternalLink,
  Lightbulb,
  MessageSquarePlus,
  RotateCcw,
  Send,
  Share2,
  Users,
} from 'lucide-react';
import { COMMUNITY_LINKS } from '../config/communityLinks';
import {
  computeAiProfile,
  computeSurvivalBadges,
  computeVocationalSummary,
} from '../config/gameBalance';
import { useGameStore } from '../store/useGameStore';
import { trackEvent } from '../utils/analytics';
import { RpgCard } from './RpgCard';
import { SpecialtyRadarChart } from './SpecialtyRadarChart';

export function VocationalReportModal() {
  const phase = useGameStore((s) => s.phase);
  const playerName = useGameStore((s) => s.playerName);
  const affinityScores = useGameStore((s) => s.affinityScores);
  const resolvedHistory = useGameStore((s) => s.resolvedHistory);
  const everEnteredAusterity = useGameStore((s) => s.everEnteredAusterity);
  const currentMinutes = useGameStore((s) => s.currentMinutes);
  const budget = useGameStore((s) => s.budget);
  const stability = useGameStore((s) => s.stability);
  const restartShift = useGameStore((s) => s.restartShift);

  const cardRef = useRef<HTMLDivElement | null>(null);
  const [exportStatus, setExportStatus] = useState<'idle' | 'exporting' | 'done' | 'error'>('idle');
  const [copiedDiscord, setCopiedDiscord] = useState(false);
  const [showFeedbackForm, setShowFeedbackForm] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [feedbackEmail, setFeedbackEmail] = useState('');
  const [feedbackUniversity, setFeedbackUniversity] = useState('');
  const [feedbackSent, setFeedbackSent] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');

  const summary = useMemo(
    () => computeVocationalSummary(affinityScores),
    [affinityScores],
  );
  const aiProfile = useMemo(
    () => computeAiProfile(resolvedHistory),
    [resolvedHistory],
  );
  const badges = useMemo(
    () => computeSurvivalBadges({ everEnteredAusterity, currentMinutes }),
    [everEnteredAusterity, currentMinutes],
  );

  if (phase !== 'REPORT') {
    return null;
  }

  const [top1, top2] = summary.topTwo;
  const shareText = `¡Sobreviví mi primer día en ChambaBit! Mi clase tech: ${summary.rpgTitle} (Top: ${top1.shortName} & ${top2.shortName}) · Perfil IA: ${aiProfile.title}.`;
  const shareUrl = typeof window !== 'undefined' ? window.location.origin : 'https://chambabit.dev';

  const handleDownloadPng = async () => {
    if (!cardRef.current || exportStatus === 'exporting') return;
    setExportStatus('exporting');
    try {
      const dataUrl = await toPng(cardRef.current, {
        pixelRatio: 2,
        backgroundColor: '#020617',
        skipFonts: true,
      });
      const safeSlug =
        playerName
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '') || 'trainee';
      const link = document.createElement('a');
      link.download = `chambabit-${safeSlug}.png`;
      link.href = dataUrl;
      link.click();
      setExportStatus('done');
      trackEvent('rpg_card_downloaded');
      window.setTimeout(() => setExportStatus('idle'), 3000);
    } catch {
      setExportStatus('error');
      window.setTimeout(() => setExportStatus('idle'), 3000);
    }
  };

  const handleCopyDiscord = async () => {
    const badgeNames = badges.map((b) => b.label).join(', ');
    const discordSnippet = [
      `**ChambaBit — Tarjeta RPG de ${playerName}**`,
      `• Clase: **${summary.rpgTitle}**`,
      `• Top 2 Especialidades: **${top1.name}** & **${top2.name}**`,
      `• Área Ciega a explorar: ${summary.blindSpot.name}`,
      `• Perfil ante IA: **${aiProfile.title}**`,
      `• Insignias: ${badgeNames}`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(discordSnippet);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = discordSnippet;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedDiscord(true);
    window.setTimeout(() => setCopiedDiscord(false), 2500);
  };

  const handleSubmitFeedback = async (e: FormEvent) => {
    e.preventDefault();
    if (!feedbackMessage.trim() || feedbackSent === 'sending') return;
    setFeedbackSent('sending');

    if (COMMUNITY_LINKS.hasFormspree) {
      try {
        const res = await fetch(COMMUNITY_LINKS.formspreeUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            playerName,
            email: feedbackEmail.trim() || 'anonimo@chambabit.local',
            university: feedbackUniversity.trim() || 'No especificada',
            message: feedbackMessage.trim(),
            topSpecialties: `${top1.id},${top2.id}`,
          }),
        });
        if (!res.ok) {
          throw new Error('Formspree error');
        }
      } catch {
        setFeedbackSent('error');
        return;
      }
    }

    setFeedbackSent('sent');
    setFeedbackMessage('');
    setFeedbackUniversity('');
  };

  // Unique authors credited
  const uniqueAuthors = Array.from(
    new Map(
      resolvedHistory.map((item) => [
        `${item.author.name}|${item.author.linkedin ?? ''}`,
        item.author,
      ]),
    ).values(),
  );

  return (
    <div
      data-testid="vocational-report-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-3 backdrop-blur-md sm:p-6"
    >
      <div className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border-2 border-cyan-500/40 bg-slate-900 shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-5 py-4">
          <div>
            <p className="font-mono text-xs font-bold text-cyan-400 uppercase">
              Fin del Turno · Diagnóstico Vocacional
            </p>
            <h2 className="text-xl font-black text-white sm:text-2xl">
              Tu Reporte ChambaBit, {playerName}
            </h2>
          </div>

          <button
            type="button"
            data-testid="play-again-btn"
            onClick={restartShift}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2 text-xs font-extrabold text-slate-950 transition hover:bg-cyan-400 sm:text-sm"
          >
            <RotateCcw className="h-4 w-4" />
            Jugar otro turno
          </button>
        </div>

        {/* Scrollable Report Body */}
        <div className="flex-1 space-y-6 overflow-y-auto p-5">
          {/* RPG Card + Export & Social */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <RpgCard
                ref={cardRef}
                playerName={playerName}
                summary={summary}
                aiProfile={aiProfile}
                badges={badges}
                affinityScores={affinityScores}
                currentMinutes={currentMinutes}
                budget={budget}
                stability={stability}
              />
            </div>

            <div className="flex flex-col justify-between gap-4 lg:col-span-5">
              <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
                <p className="flex items-center gap-2 text-xs font-extrabold text-amber-300 uppercase">
                  <Award className="h-4 w-4" />
                  Insignias de Supervivencia
                </p>
                <div className="space-y-2">
                  {badges.map((badge) => (
                    <div
                      key={badge.id}
                      className="rounded-xl border border-slate-800 bg-slate-900/90 p-2.5"
                    >
                      <p className="text-xs font-bold text-white">{badge.label}</p>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        {badge.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5 rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
                <button
                  type="button"
                  data-testid="download-rpg-png-btn"
                  onClick={handleDownloadPng}
                  disabled={exportStatus === 'exporting'}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-extrabold text-slate-950 shadow transition hover:bg-emerald-400 disabled:opacity-60"
                >
                  <Download className="h-4 w-4" />
                  {exportStatus === 'exporting'
                    ? 'Generando PNG...'
                    : exportStatus === 'done'
                      ? '¡Tarjeta PNG descargada!'
                      : exportStatus === 'error'
                        ? 'Reintentar descarga PNG'
                        : 'Descargar Tarjeta RPG (PNG)'}
                </button>

                <div className="grid grid-cols-2 gap-2 text-xs font-bold">
                  <a
                    href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 py-2 text-slate-200 transition hover:border-cyan-400/50 hover:text-white"
                  >
                    <Share2 className="h-3.5 w-3.5 text-sky-400" />
                    LinkedIn
                  </a>
                  <a
                    href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 py-2 text-slate-200 transition hover:border-cyan-400/50 hover:text-white"
                  >
                    <Share2 className="h-3.5 w-3.5 text-cyan-400" />
                    Compartir en X
                  </a>
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 py-2 text-slate-200 transition hover:border-emerald-400/50 hover:text-white"
                  >
                    <Share2 className="h-3.5 w-3.5 text-emerald-400" />
                    WhatsApp
                  </a>
                  <button
                    type="button"
                    onClick={handleCopyDiscord}
                    className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 py-2 text-slate-200 transition hover:border-indigo-400/50 hover:text-white"
                  >
                    {copiedDiscord ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                        ¡Copiado!
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5 text-indigo-400" />
                        Texto Discord
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* 7D Diagnostic + AI Profile */}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
              <h3 className="text-sm font-extrabold text-white">
                Afinidad en las 7 Especialidades Tech
              </h3>
              <p className="mt-1 text-xs text-slate-400">
                Tu Top 2 destaca lo que te salió más natural hoy. Tu Área Ciega es una excelente puerta para seguir curioseando.
              </p>

              <div className="my-3">
                <SpecialtyRadarChart
                  affinityScores={affinityScores}
                  topTwoIds={[top1.id, top2.id]}
                />
              </div>

              <div className="space-y-1.5">
                {summary.ranked.map((row, idx) => (
                  <div key={row.meta.id} className="flex items-center gap-2 text-xs">
                    <span className="w-24 shrink-0 font-semibold text-slate-300">
                      {idx < 2 ? `★ ${row.meta.shortName}` : row.meta.shortName}
                    </span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${row.percent}%`,
                          backgroundColor: row.meta.colorHex,
                        }}
                      />
                    </div>
                    <span className="w-9 text-right font-mono text-[11px] text-slate-400">
                      {row.percent}%
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
              <div>
                <p className="flex items-center gap-2 text-xs font-extrabold text-violet-300 uppercase">
                  <Bot className="h-4 w-4" />
                  Tu Perfil frente a la IA
                </p>
                <h3 className="mt-1 text-lg font-black text-white">{aiProfile.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">
                  {aiProfile.summary}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center font-mono text-xs">
                <div className="rounded-xl border border-slate-800 bg-slate-900 p-2">
                  <p className="text-base font-black text-emerald-300">
                    {aiProfile.counts.ia_critical_audit}
                  </p>
                  <p className="text-[10px] text-slate-400">Auditadas</p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-900 p-2">
                  <p className="text-base font-black text-cyan-300">
                    {aiProfile.counts.ia_blind_trust}
                  </p>
                  <p className="text-[10px] text-slate-400">A ciegas</p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-900 p-2">
                  <p className="text-base font-black text-amber-300">
                    {aiProfile.counts.manual}
                  </p>
                  <p className="text-[10px] text-slate-400">Manuales</p>
                </div>
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-bold text-slate-300">Ejemplos reales de tu turno:</p>
                <ul className="space-y-1 text-xs text-slate-400">
                  {aiProfile.examples.map((ex, i) => (
                    <li key={i} className="rounded-lg bg-slate-900/80 px-2.5 py-1.5 text-slate-200">
                      • {ex}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Learning Notes + Community Credits */}
          <div className="rounded-2xl border border-amber-500/30 bg-slate-950/60 p-4">
            <h3 className="flex items-center gap-2 text-sm font-extrabold text-amber-300">
              <Lightbulb className="h-4 w-4" />
              ¿Qué acabas de aprender sin darte cuenta?
            </h3>
            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {resolvedHistory.map((item) => (
                <div
                  key={item.scenarioId}
                  className="rounded-xl border border-slate-800 bg-slate-900/80 p-3"
                >
                  <p className="text-xs font-bold text-white">{item.title}</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
                    {item.learningNote}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-3 text-[11px] text-slate-400">
              <span className="flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-cyan-400" />
                Créditos de escenarios (CC BY-SA 4.0):
              </span>
              <div className="flex flex-wrap gap-2">
                {uniqueAuthors.map((author, i) =>
                  author.linkedin && author.linkedin.startsWith('https://') && !author.anonymous ? (
                    <a
                      key={i}
                      href={author.linkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 text-cyan-300 hover:border-cyan-400"
                    >
                      {author.name}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : (
                    <span
                      key={i}
                      className="rounded-md border border-slate-800 bg-slate-900 px-2 py-0.5 text-slate-300"
                    >
                      {author.name}
                      {author.role ? ` (${author.role})` : ''}
                    </span>
                  ),
                )}
              </div>
            </div>
          </div>

          {/* Community Actions */}
          <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 className="text-sm font-extrabold text-white">
                  ¿Estudias o trabajas en tecnología?
                </h4>
                <p className="text-xs text-slate-400">
                  ChambaBit es 100% open-source y gratuito. Ayuda a más ingresantes compartiendo tu experiencia.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <a
                  href={COMMUNITY_LINKS.donateScenarioUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/15 px-3.5 py-2 text-xs font-bold text-amber-200 transition hover:bg-amber-500/25"
                >
                  Dona un escenario (Seniors)
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>

                <button
                  type="button"
                  onClick={() => setShowFeedbackForm((prev) => !prev)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-bold text-slate-200 transition hover:border-cyan-400/50 hover:text-white"
                >
                  <MessageSquarePlus className="h-3.5 w-3.5 text-cyan-400" />
                  Feedback / Universidades
                </button>
              </div>
            </div>

            {showFeedbackForm && (
              <form
                onSubmit={handleSubmitFeedback}
                className="mt-4 space-y-2.5 border-t border-slate-800 pt-3"
              >
                {feedbackSent === 'sent' ? (
                  <p className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 p-3 text-xs font-semibold text-emerald-200">
                    ¡Gracias por tu comentario! Nos ayuda a seguir mejorando ChambaBit.
                  </p>
                ) : (
                  <>
                    {feedbackSent === 'error' && (
                      <p className="rounded-xl border border-rose-500/40 bg-rose-500/15 p-2.5 text-xs font-semibold text-rose-200">
                        No se pudo enviar tu mensaje al servidor externo. Intenta nuevamente en unos momentos.
                      </p>
                    )}
                    <textarea
                      required
                      rows={2}
                      value={feedbackMessage}
                      onChange={(e) => setFeedbackMessage(e.target.value)}
                      placeholder="Cuéntanos qué te pareció ChambaBit, qué mejorarías o cualquier comentario o propuesta..."
                      className="w-full resize-none rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                    />
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <input
                        type="email"
                        value={feedbackEmail}
                        onChange={(e) => setFeedbackEmail(e.target.value)}
                        placeholder="Tu correo (opcional)"
                        className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                      />
                      <input
                        type="text"
                        value={feedbackUniversity}
                        onChange={(e) => setFeedbackUniversity(e.target.value)}
                        placeholder="Tu universidad o institución (opcional)"
                        className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-slate-500">
                        {COMMUNITY_LINKS.hasFormspree
                          ? 'Envío directo vía Formspree.'
                          : 'Modo demo local (configura VITE_FORMSPREE_URL para envío externo).'}
                      </span>
                      <button
                        type="submit"
                        disabled={feedbackSent === 'sending'}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-cyan-500 px-4 py-1.5 text-xs font-extrabold text-slate-950 transition hover:bg-cyan-400"
                      >
                        <Send className="h-3.5 w-3.5" />
                        Enviar
                      </button>
                    </div>
                  </>
                )}
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
