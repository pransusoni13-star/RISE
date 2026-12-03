import React, { useCallback, useRef, useState } from "react";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useFormDraft } from "../services/useFormDraft";
import { LoadFailure, LoadPending } from "../components/load-failure";
import { TourSlides } from "../components/tour-slides";
import { markRequiredTourCompleted } from "../services/tourState";
import { TOUR_STEPS } from "../services/tourGuide";
import { hasSavedProfile } from "../services/personalization";
import { consentRepository } from "../services/consentRepository";
import { isMemberDataLocked, subscribeSessionChanges } from "../services/auth";

export default function TourScreen() {
  const { required } = useLocalSearchParams<{ required?: string }>();
  return required === "1" ? <RequiredTour /> : <TourPreview />;
}

/** Static help stays available without reading a signed-out member’s drafts. */
function TourPreview() {
  const [index, setIndex] = useState(0);
  const [canExplore, setCanExplore] = useState(false);
  useFocusEffect(useCallback(() => {
    let active = true, request = 0;
    const refresh = () => {
      const revision = ++request;
      void isMemberDataLocked().then(async locked => !locked && await hasSavedProfile() && await consentRepository.hasCurrentConsent())
        .then(allowed => { if (active && revision === request) setCanExplore(Boolean(allowed)); })
        .catch(() => { if (active && revision === request) setCanExplore(false); });
    };
    refresh();
    const dispose = subscribeSessionChanges(() => { setCanExplore(false); refresh(); });
    return () => { active = false; dispose(); };
  }, []));
  const close = () => { if (router.canGoBack()) router.back(); else router.replace("/" as never); };
  return <TourSlides index={index} onIndex={setIndex} onClose={close} canExplore={canExplore} />;
}

function RequiredTour() {
  const draft = useFormDraft("tour", { index: 0 }, { pathname: "/tour" });
  const index = Number.isInteger(draft.value.index) ? Math.max(0, Math.min(TOUR_STEPS.length - 1, draft.value.index)) : 0;
  const [, setIndex] = draft.field("index");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const lock = useRef(false);
  const close = async () => {
    if (lock.current) return;
    lock.current = true; setBusy(true); setError("");
    try { await draft.flush(); await markRequiredTourCompleted(); await draft.clear().catch(() => undefined); router.replace("/(tabs)/today" as never); }
    catch { setError("Couldn’t save the tour. Try again."); }
    finally { lock.current = false; setBusy(false); }
  };
  if (draft.loadError) return <LoadFailure onRetry={draft.retry} />;
  if (!draft.ready) return <LoadPending />;
  return <TourSlides index={index} onIndex={setIndex} onClose={() => void close()} busy={busy} error={error} required />;
}
