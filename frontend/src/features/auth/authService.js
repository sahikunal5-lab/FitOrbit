
import { supabase } from "../../lib/supabaseClient";




export async function signUp({
  name,
  email,
  password,
}) {
  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,

    options: {
      data: {
        full_name: name.trim(),
      },

      emailRedirectTo:
        `${window.location.origin}/login`,
    },
  });

  if (error) {
    throw error;
  }

  return data;
}



export async function signIn({ email, password }) {
  const { data, error } =
    await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

  if (error) {
    throw error;
  }

  return data;
}



export async function signOut() {
  const { error } = await supabase.auth.signOut({
    scope: "local",
  });

  if (error) {
    throw error;
  }
}




export async function getSession() {
  const { data, error } =
    await supabase.auth.getSession();

  if (error) {
    throw error;
  }

  return data.session;
}




export async function getAccessToken() {
  const session = await getSession();

  return session?.access_token ?? null;
}





export async function resendSignupConfirmation(email) {
  const { error } = await supabase.auth.resend({
    type: "signup",

    email: email.trim(),

    options: {
      emailRedirectTo:
        `${window.location.origin}/login`,
    },
  });

  if (error) {
    throw error;
  }
}


export async function requestPasswordReset(email) {

  const { error } =
    await supabase.auth.resetPasswordForEmail(
      email.trim(),
      {
        redirectTo:
          `${window.location.origin}/reset-password`,
      }
    );

  if (error) {
    throw error;
  }
}



export async function updatePassword(newPassword) {

  const { data, error } = await supabase.auth.updateUser({
    password: newPassword,
  });

  if (error) {
    throw error;
  }

  return data;
}
