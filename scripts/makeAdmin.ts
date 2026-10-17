import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';

// 🔒 Variables SOLO backend (no NEXT_PUBLIC)
const supabaseUrl = process.env.SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  throw new Error('❌ Variables de entorno no cargadas');
}

const supabase = createClient(supabaseUrl, serviceRoleKey);

async function makeAdmin() {
  const email = 'juancampos77774444@gmail.com';

  console.log('🔍 Buscando usuario:', email);

  const { data, error } = await supabase.auth.admin.listUsers();

  if (error) {
    console.error('❌ Error listando usuarios:', error);
    return;
  }

  const user = data.users.find((u) => u.email === email);

  if (!user) {
    console.error('❌ Usuario no encontrado');
    return;
  }

  const { error: updateError } =
    await supabase.auth.admin.updateUserById(user.id, {
      user_metadata: {
        role: 'admin',
        is_admin: true,
      },
    });

  if (updateError) {
    console.error('❌ Error actualizando usuario:', updateError);
    return;
  }

  console.log(`✅ Usuario ${email} ahora es ADMIN`);
}

makeAdmin();
