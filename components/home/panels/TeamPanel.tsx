import Image from "next/image";
import { teamContent } from "@/content/team";
import type { LiveTeamConfig } from "@/lib/admin-types";
import { isSafeExternalHttpsUrl } from "@/lib/validation";
import { valueOrTba } from "./PanelDetailList";
import { SlashDivider } from "./SlashDivider";

export function TeamPanel({
  config = teamContent,
}: {
  config?: LiveTeamConfig;
}) {
  const publishedMembers = config.members.filter(
    (member) => member.consentToPublish
  );

  return (
    <div className="space-y-6">
      {teamContent.groups.map((group, groupIndex) => {
        const members = publishedMembers.filter(
          (member) => member.group === group.id
        );

        return (
          <div key={group.id} className="space-y-6">
            {groupIndex > 0 ? <SlashDivider /> : null}
            <section className="space-y-3">
            <h3 className="text-center font-display text-[28px] font-bold uppercase text-[var(--color-text)]">
              {group.title}
            </h3>

            {members.length > 0 ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {members.map((member) => {
                  const hasPhoto = member.photoPath.trim().length > 0;
                  const isSvg = member.photoPath.endsWith(".svg");
                  const isRemote = !member.photoPath.startsWith("/");
                  const safeLinkedin =
                    member.linkedin &&
                    member.linkedin.trim().length > 0 &&
                    isSafeExternalHttpsUrl(member.linkedin)
                      ? member.linkedin
                      : "";

                  return (
                    <article
                      key={`${member.group}-${member.name}`}
                      className="group space-y-4 rounded-[28px] border border-[var(--color-border)] bg-[var(--color-surface-glass)] p-5 text-center backdrop-blur-md transition duration-300 hover:-translate-y-2 hover:border-[var(--color-accent)] hover:shadow-[0_20px_40px_-18px_rgba(65,105,225,0.7)] motion-reduce:hover:translate-y-0"
                    >
                      <div className="relative mx-auto aspect-square w-full max-w-[112px]">
                        <div aria-hidden="true" className="absolute inset-0 rounded-full bg-[conic-gradient(#4169E1,#9DB4FF,transparent_55%,#4169E1)] group-hover:animate-spin motion-reduce:animate-none" />
                        <div className="absolute inset-[5px] overflow-hidden rounded-full bg-[var(--color-surface)]">
                        {hasPhoto ? (
                          <>
                            <Image
                              src={member.photoPath}
                              alt={`${member.name}, ${member.role}`}
                              fill
                              sizes="(max-width: 640px) 100vw, 240px"
                              unoptimized={isSvg || isRemote}
                              className="object-cover grayscale contrast-125 transition duration-300 group-hover:scale-105 group-hover:grayscale-0"
                            />
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-0 bg-[#4169E1]/15 mix-blend-multiply transition-opacity duration-300 group-hover:opacity-0"
                            />
                          </>
                        ) : (
                          <div className="flex h-full w-full items-center justify-center px-3 text-center">
                            <span className="font-mono text-[12px] text-[var(--color-muted)]">
                              {valueOrTba(member.name)}
                            </span>
                          </div>
                        )}
                        </div>
                      </div>

                      <div className="space-y-1">
                        <p className="text-[15px] font-semibold text-[var(--color-text)]">
                          {valueOrTba(member.name)}
                        </p>
                        <p className="text-[13px] text-[var(--color-muted)]">
                          {valueOrTba(member.role)}
                        </p>
                        {safeLinkedin ? (
                          <a
                            href={safeLinkedin}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-block pt-1 text-[13px] text-[var(--color-accent)] underline-offset-4 hover:underline"
                          >
                            {config.linkedinLabel}
                          </a>
                        ) : null}
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-[14px] border border-[var(--color-border)] bg-[var(--color-surface-glass)] backdrop-blur-md shadow-[inset_0_1px_0_var(--color-specular),0_5px_0_rgba(0,0,0,0.14),0_18px_30px_-14px_rgba(0,0,0,0.4)] p-5">
                <p className="text-[14px] text-[var(--color-muted)]">
                  {group.emptyMessage}
                </p>
              </div>
            )}
            </section>
          </div>
        );
      })}
    </div>
  );
}
