import { useEffect, useState } from "react";
import { AppState } from "react-native";
import {
  localCalendarKey,
  millisecondsUntilNextLocalDay,
} from "./localCalendar";

/** Refresh date-gated screens at local midnight and when returning to the app. */
export function useLocalDay() {
  const [day, setDay] = useState(() => localCalendarKey());
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const refresh = () => {
      clearTimeout(timer);
      setDay(localCalendarKey());
      timer = setTimeout(refresh, millisecondsUntilNextLocalDay());
    };
    refresh();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") refresh();
    });
    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, []);
  return day;
}
