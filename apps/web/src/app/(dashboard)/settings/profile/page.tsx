"use client";

import { useQuery } from "@tanstack/react-query";
import { FormEvent, useState } from "react";
import { toast } from "sonner";
import { graphqlRequest, unwrapGraphQL } from "../../../../lib/graphql";
import type { UserProfile } from "../../../../lib/types";

export default function ProfilePage() {
  const [fullName, setFullName] = useState("");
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
    try {
      await graphqlRequest("mutation UpdateProfile($input: JSON!) { updateProfile(input: $input) }", { input: { fullName } });
      toast.success("Profile updated");
      profile.refetch();
    } catch {
      toast.error("Unable to update profile");
    }
  }
  return (
    <><div className="page-heading"><div><h1>Profile</h1><p>Update your personal information.</p></div></div>
      <section className="card settings-panel" style={{ padding:18 }}>
        <form className="form" onSubmit={save}>
          <div className="field"><label htmlFor="fullName">Full name</label><input className="input" id="fullName" value={fullName} onChange={(event) => setFullName(event.target.value)} /></div>
          <div className="field"><label>Email address</label><input className="input" value={profile.data?.email || ""} disabled /></div>
          <button className="button button-primary" style={{ alignSelf:"flex-start" }}>Save changes</button>
        </form>
      </section>
    </>
  );
}
