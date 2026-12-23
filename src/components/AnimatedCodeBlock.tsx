import React, { useState, useEffect, useRef, useMemo } from 'react';
import { CodeExample } from '../types';
import { Check, Copy, Pause, Play, RotateCcw, StepForward } from 'lucide-react';
import { highlightToVsCodeLines } from '../lib/highlightVsCode';

interface AnimatedCodeBlockProps {
  codeExample: CodeExample;
}

export const AnimatedCodeBlock: React.FC<AnimatedCodeBlockProps> = ({ codeExample }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeStepIndex, setActiveStepIndex] = useState<number>(-1);
  const [copied, setCopied] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<1 | 1.5 | 2>(1);

  const steps = codeExample.executionSteps || [];
  const highlightedLines = useMemo(() => {
    return highlightToVsCodeLines(codeExample.code, codeExample.language);
  }, [codeExample.code, codeExample.language]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const activeLineNumber = activeStepIndex >= 0 && steps[activeStepIndex] 
    ? steps[activeStepIndex].line 
    : null;

  useEffect(() => {
    if (isPlaying && steps.length > 0) {
      const delay = (2000 / playbackSpeed);
      timerRef.current = setTimeout(() => {
        setActiveStepIndex((prev) => {
          if (prev + 1 >= steps.length) {
            setIsPlaying(false);
            return 0;
          }
          return prev + 1;
        });
      }, delay);
    }

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [isPlaying, activeStepIndex, steps.length, playbackSpeed]);

  const handleTogglePlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (steps.length === 0) return;
    if (activeStepIndex === -1) {
      setActiveStepIndex(0);
      setIsPlaying(true);
    } else {
      setIsPlaying(!isPlaying);
    }
  };

  const handleStepForward = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsPlaying(false);
    setActiveStepIndex((prev) => (prev + 1) % steps.length);
  };

  const handleReset = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsPlaying(false);
    setActiveStepIndex(-1);
  };

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(codeExample.code).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const control = 'inline-flex h-9 items-center gap-1.5 rounded px-2.5 text-[13px] text-[#a3a6ac] transition-colors hover:bg-white/10 hover:text-white';
  const activeStep = activeStepIndex >= 0 ? steps[activeStepIndex] : undefined;
  const output = activeStep?.output || codeExample.output;

  return (
    // Code stays dark in both themes
    <div className="vscode-editor overflow-hidden rounded-lg border border-[#35383d]">
      <div className="flex flex-wrap items-center justify-between gap-x-3 border-b border-[#35383d] py-1 pl-4 pr-1.5">
        <span className="py-1.5 text-[13px] text-[#a3a6ac] [overflow-wrap:anywhere]">
          {codeExample.filename || `snippet.${codeExample.language}`}
        </span>
        <div className="-ml-2.5 flex flex-wrap items-center font-sans">
          {steps.length > 0 && (
            <>
              <button type="button" onClick={handleTogglePlay} className={control}>
                {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                {isPlaying ? 'Pause' : 'Step through'}
              </button>
              <button type="button" onClick={handleStepForward} className={control} title="Next step" aria-label="Next step">
                <StepForward className="h-3.5 w-3.5" />
              </button>
              {activeStep && (
                <button type="button" onClick={handleReset} className={control} title="Reset" aria-label="Reset">
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setPlaybackSpeed((prev) => (prev === 1 ? 1.5 : prev === 1.5 ? 2 : 1));
                }}
                className={`${control} tabular-nums`}
                title="Playback speed"
              >
                {playbackSpeed}×
              </button>
            </>
          )}
          <button type="button" onClick={handleCopy} className={control}>
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      </div>

      {activeStep && (
        <div role="status" className="border-b border-[#35383d] bg-white/5 px-4 py-3 font-sans text-sm leading-relaxed text-white">
          <span className="mr-2 tabular-nums text-[#a3a6ac]">
            Step {activeStepIndex + 1} of {steps.length}, line {activeStep.line}
          </span>
          {activeStep.explanation}
        </div>
      )}

      <div className="overflow-x-auto py-3 text-[13px] leading-[1.7]">
        <table className="w-full border-collapse">
          <tbody>
            {highlightedLines.map((line) => {
              const isActive = activeLineNumber === line.lineNumber;
              return (
                <tr key={line.lineNumber} className={isActive ? 'bg-[#ff8a4c]/20' : ''}>
                  <td className={`w-11 select-none pr-4 text-right tabular-nums ${isActive ? 'text-white' : 'text-[#7d828b]'}`}>
                    {line.lineNumber}
                  </td>
                  <td className="whitespace-pre pr-4" dangerouslySetInnerHTML={{ __html: line.html || '&nbsp;' }} />
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {output && (
        <div className="border-t border-[#35383d] px-4 py-3 text-[13px]">
          <div className="mb-1 font-sans text-[#a3a6ac]">Output</div>
          <pre className="overflow-x-auto">
            <code>{output}</code>
          </pre>
        </div>
      )}
    </div>
  );
};
