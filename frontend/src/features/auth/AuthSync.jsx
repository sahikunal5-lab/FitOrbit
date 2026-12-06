
import { useEffect } from "react";
import { useDispatch } from "react-redux";

import { supabase } from "../../lib/supabaseClient";

import {
  clearProfileCaches,
} from "../../services/profileCache";

import {
  authChanged,
  recoveryStarted,
  recoveryFinished,
} from "./authSlice";

import {
  saveRecoveryMarker,
  hasValidRecoveryMarker,
  clearRecoveryMarker,
} from "./recoverySession";


export default function AuthSync() {

  const dispatch = useDispatch();

  useEffect(() => {

    let active = true;
    let previousUserId = null;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (event, session) => {

        if (!active) return;

        

        const user = session?.user;
        const nextUserId = user?.id ?? null;
        
        if (
          event === "SIGNED_OUT" ||
          !nextUserId ||
          (
            previousUserId !== null &&
            previousUserId !== nextUserId
          )
        ) {
          clearProfileCaches();
        }

        previousUserId = nextUserId;
        const currentUser = user
          ? {
            id: user.id,
            email: user.email ?? null,
          }
          : null;

        dispatch(authChanged(currentUser));


        

        if (event === "PASSWORD_RECOVERY") {

          const onResetPage =
            window.location.pathname.replace(/\/+$/, "")
            === "/reset-password";

          if (user?.id && onResetPage) {

            saveRecoveryMarker(user.id);

            dispatch(recoveryStarted());

          }

          return;
        }


        

        if (event === "INITIAL_SESSION") {

          if (
            user?.id &&
            hasValidRecoveryMarker(user.id)
          ) {

            dispatch(recoveryStarted());

          } else {

            clearRecoveryMarker();

            dispatch(recoveryFinished());

          }

          return;
        }


      

        if (event === "SIGNED_OUT") {

          clearRecoveryMarker();

          dispatch(recoveryFinished());

        }

      }
    );

    return () => {

      active = false;

      subscription.unsubscribe();

    };

  }, [dispatch]);

  return null;
}
