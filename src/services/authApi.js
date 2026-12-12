import { supabase } from './supabase.js'

export function signIn(email, password) {
  return supabase.auth.signInWithPassword({ email, password })
}

export function signUp({ email, password, displayName }) {
  return supabase.auth.signUp({
    email,
    password,
    options: { data: displayName ? { display_name: displayName } : {} },
  })
}

export function signOut() {
  return supabase.auth.signOut()
}

export function authErrorMessage(error) {
  if (error?.name === 'AuthRetryableFetchError') {
    return 'مفيش اتصال بالإنترنت أو السيرفر مش بيرد. جرّبي تاني.'
  }
  switch (error?.code) {
    case 'invalid_credentials':
      return 'الإيميل أو الباسورد غلط.'
    case 'email_not_confirmed':
      return 'لازم تأكّدي الإيميل الأول. شوفي رسالة التأكيد في بريدك.'
    case 'user_already_exists':
    case 'email_exists':
      return 'الإيميل ده متسجّل قبل كده. جرّبي تسجّلي دخول.'
    case 'weak_password':
      return 'الباسورد ضعيفة. استخدمي 8 حروف أو أرقام على الأقل.'
    case 'over_request_rate_limit':
    case 'over_email_send_rate_limit':
      return 'محاولات كتير في وقت قصير. استني شوية وجرّبي تاني.'
    case 'signup_disabled':
      return 'التسجيل متوقف حالياً.'
    case 'validation_failed':
      return 'تأكدي إن الإيميل مكتوب صح.'
    default:
      return 'حصلت مشكلة غير متوقعة. جرّبي تاني.'
  }
}
