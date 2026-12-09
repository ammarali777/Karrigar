import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
export async function POST(){const jar=await cookies();jar.set('kn_session','',{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/',maxAge:0});return NextResponse.redirect(new URL('/',process.env.APP_URL||'http://localhost:3000'),303);}
