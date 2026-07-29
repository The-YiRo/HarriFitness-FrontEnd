import { createClient } from '@supabase/supabase-js';

// API key de SupaBase y las url
const supabaseUrl = 'https://vtosouhzkxcitcaaxdqu.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ0b3NvdWh6a3hjaXRjYWF4ZHF1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODUxNTg4MTcsImV4cCI6MjEwMDczNDgxN30.IYrTpskv62Oki1E19Jbr0hr1ZMOpORpddfJB5lkPX5k';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);