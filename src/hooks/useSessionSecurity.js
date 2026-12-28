
import { useEffect, useRef } from "react";

const INACTIVITY_LIMIT = 5 * 60 * 1000;

export default function useSessionSecurity(isAuthenticated, logout) {
  const logoutStarted = useRef(false);

  useEffect(() => {
    if (!isAuthenticated) {
      logoutStarted.current = false;
      return;
    }

    let inactivityTimer;

    const secureLogout = async (reason) => {
      if (logoutStarted.current) return;

      logoutStarted.current = true;
      console.warn(`Faculty session ended: ${reason}`);

      try {
        await logout();
      } catch (error) {
        console.error("Automatic logout failed:", error);
      }
    };

    const resetInactivityTimer = () => {
      if (logoutStarted.current || document.hidden) return;

      window.clearTimeout(inactivityTimer);

      inactivityTimer = window.setTimeout(() => {
        secureLogout("5 minutes of inactivity");
      }, INACTIVITY_LIMIT);
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        secureLogout("Browser tab or window became hidden");
      }
    };

    const activityEvents = [
      "mousedown",
      "mousemove",
      "keydown",
      "scroll",
      "touchstart",
      "click",
      "wheel"
    ];

    activityEvents.forEach((eventName) => {
      window.addEventListener(eventName, resetInactivityTimer, {
        passive: true
      });
    });

    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange
    );

    resetInactivityTimer();

    return () => {
      window.clearTimeout(inactivityTimer);

      activityEvents.forEach((eventName) => {
        window.removeEventListener(eventName, resetInactivityTimer);
      });

      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange
      );
    };
  }, [isAuthenticated, logout]);
}
