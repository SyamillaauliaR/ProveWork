import { queryOptions } from "@tanstack/react-query";
import { getOwnProfile, getPublicProfile } from "./profile.functions";

export function ownProfileQueryOptions() {
  return queryOptions({
    queryKey: ["own-profile"],
    queryFn: () => getOwnProfile(),
    staleTime: 30_000,
  });
}

export function publicProfileQueryOptions(slug: string) {
  return queryOptions({
    queryKey: ["public-profile", slug],
    queryFn: () => getPublicProfile({ data: { slug } }),
    staleTime: 60_000,
  });
}
