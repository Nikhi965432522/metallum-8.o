"use client";

import Image from "next/image";
import { teamContent } from "@/content/team";
import type { LiveTeamConfig } from "@/lib/admin-types";
import { isSafeExternalHttpsUrl } from "@/lib/validation";
import { Orbit } from "../Orbit";
import { valueOrTba } from "./PanelDetailList";

export function TeamPanel({ config = teamContent }: { config?: LiveTeamConfig }) {
  const published = config.members.filter((member) => member.consentToPublish);

  return (
    <div className="space-y-12">
      {teamContent.groups.map((group) => {
        const members = published.filter((member) => member.group === group.id);

        return (
          <section key={group.id}>
            <h3 className="text-center font-display text-[28px] font-bold uppercase text-[var(--color-text)]">
              {group.title}
            </h3>
            {members.length === 0 ? (
              <p className="pt-3 text-center text-[14px] text-[var(--color-muted)]">{group.emptyMessage}</p>
            ) : (
              <Orbit
                label={group.title}
                items={members.map((member) => {
                  const photo = member.photoPath.trim();
                  const linkedin =
                    member.linkedin && isSafeExternalHttpsUrl(member.linkedin) ? member.linkedin : "";
                  return {
                    key: `${member.group}-${member.name}`,
                    node: (
                      <article className="group relative aspect-[4/5] overflow-hidden rounded-[18px] border border-[var(--color-border)] bg-[linear-gradient(160deg,#1b2440,#08090b)] shadow-[0_24px_40px_-16px_rgba(65,105,225,0.6)]">
                        {photo ? (
                          <Image
                            src={photo}
                            alt={`${member.name}, ${member.role}`}
                            fill
                            sizes="250px"
                            unoptimized={photo.endsWith(".svg") || !photo.startsWith("/")}
                            className="object-cover transition duration-500 group-hover:scale-110"
                          />
                        ) : null}
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black via-black/80 to-transparent p-4 pt-12 text-white">
                          <p className="font-display text-[22px] font-bold uppercase leading-none">{valueOrTba(member.name)}</p>
                          <p className="mt-1 text-[13px] text-white/75">{valueOrTba(member.role)}</p>
                          {linkedin ? (
                            <a href={linkedin} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-[13px] text-[#9DB4FF] underline-offset-4 hover:underline">
                              {config.linkedinLabel}
                            </a>
                          ) : null}
                        </div>
                      </article>
                    ),
                  };
                })}
              />
            )}
          </section>
        );
      })}
    </div>
  );
}
