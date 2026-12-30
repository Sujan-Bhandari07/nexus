"use client";

import { useQuery } from "@tanstack/react-query";
import { FormEvent, useState } from "react";
import { LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { graphqlRequest, unwrapGraphQL } from "../../../../lib/graphql";
import type { UserProfile } from "../../../../lib/types";
import { ProfileSkeleton } from "../../../../components/skeletons";

export default function ProfilePage() {
  const [fullName, setFullName] = useState("");
  const [saving, setSaving] = useState(false);
  const profile = useQuery({
    queryKey:["profile"],
    queryFn: async () => {
      const response = await graphqlRequest<{ me: unknown }>("query Me { me }");
      const user = unwrapGraphQL<UserProfile>(response.me);
      setFullName(user.fullName);
      return user;
    },
  });
  async function save(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      await graphqlRequest("mutation UpdateProfile($input: JSON!) { updateProfile(input: $input) }", { input: { fullName } });
      toast.success("Profile updated");
      profile.refetch();
    } catch {
      toast.error("Unable to update profile");
    } finally {
      setSaving(false);
    }
  }
  return (
    <><div className="page-heading"><div><h1>Profile</h1><p>Update your personal information.</p></div></div>
      {profile.isPending ? <ProfileSkeleton /> : profile.isError ? <div className="empty"><div><strong>Profile could not be loaded</strong><button className="button button-secondary" onClick={() => void profile.refetch()}>Try again</button></div></div> :
      <section className="card settings-panel" style={{ padding:18 }}>
        <form className="form" onSubmit={save}>
          <div className="field"><label htmlFor="fullName">Full name</label><input className="input" id="fullName" value={fullName} onChange={(event) => setFullName(event.target.value)} /></div>
          <div className="field"><label>Email address</label><input className="input" value={profile.data?.email || ""} disabled /></div>
          <button className="button button-primary" style={{ alignSelf:"flex-start", minWidth:132 }} disabled={saving}>{saving && <LoaderCircle className="inline-spinner" size={15} />}{saving ? "Saving changes…" : "Save changes"}</button>
        </form>
      </section>}
    </>
  );
}
