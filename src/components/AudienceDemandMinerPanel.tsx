"use client";

import Link from "next/link";
import { Sparkles, MessageSquareQuote, TrendingUp, ArrowRight, Info } from "lucide-react";
import { mineAudienceIdeas, type MinedAudienceIdea, type CommentInput } from "@/domain/comment-idea-miner";

export function AudienceDemandMinerPanel({
  videoTitle,
  rawComments,
  isOverview = false,
}: {
  videoTitle?: string;
  rawComments?: CommentInput[];
  isOverview?: boolean;
}) {
  const ideas: MinedAudienceIdea[] = rawComments && rawComments.length > 0
    ? mineAudienceIdeas(rawComments)
    : [];

  return (
    <section className="audience-demand-panel" aria-label="Audience demand & comment idea radar">
      <header className="audience-demand-header">
        <div className="audience-demand-title">
          <span className="audience-demand-badge">
            <TrendingUp size={13} /> AUDIENCE DEMAND RADAR
          </span>
          <h3>Turn Viewer Requests into Your Next Viral Video</h3>
          <p>
            Scans saved viewer comments on this video for explicit challenge dares, city/location suggestions, and sequel requests.
          </p>
        </div>
      </header>

      {isOverview ? (
        <div className="audience-demand-empty">
          <Info size={16} />
          <p>
            Choose a specific video from the list above to inspect its real viewer comments and extract audience challenge requests.
          </p>
        </div>
      ) : !rawComments || rawComments.length === 0 ? (
        <div className="audience-demand-empty">
          <Info size={16} />
          <p>
            No comments saved for <strong>{videoTitle ?? "this video"}</strong> yet. When viewers leave comments on your posts, background checks will sync them here.
          </p>
        </div>
      ) : ideas.length === 0 ? (
        <div className="audience-demand-empty">
          <Info size={16} />
          <p>
            No viewer challenges, location dares or sequel requests detected in the {rawComments.length} saved comment{rawComments.length === 1 ? "" : "s"} for this video.
          </p>
        </div>
      ) : (
        <div className="audience-demand-grid">
          {ideas.map((idea) => (
            <article key={idea.id} className="audience-demand-card">
              <div className="audience-card-top">
                <span className={`audience-card-badge badge-${idea.badge.toLowerCase().replace(/\s+/g, "-")}`}>
                  {idea.badge}
                </span>
                <span className="audience-request-count">
                  <MessageSquareQuote size={13} /> {idea.requestCount} matching request{idea.requestCount === 1 ? "" : "s"}
                </span>
              </div>

              <h4>{idea.title}</h4>
              <p className="audience-premise">{idea.premise}</p>

              <div className="audience-quotes-list">
                {idea.sampleQuotes.map((quote, qIdx) => (
                  <div key={qIdx} className="audience-quote-item">
                    <span>“{quote.text}”</span>
                    <small className="audience-quote-author">
                      — {quote.author} {quote.platform ? `· ${quote.platform}` : ""}
                    </small>
                  </div>
                ))}
              </div>

              <div className="audience-card-actions">
                <Link
                  className="btn primary audience-create-btn"
                  href={`/ideas?new=1&seed=${encodeURIComponent(idea.composerParams.idea)}&title=${encodeURIComponent(idea.composerParams.title)}`}
                >
                  <Sparkles size={14} /> Turn into Next Video <ArrowRight size={14} />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
