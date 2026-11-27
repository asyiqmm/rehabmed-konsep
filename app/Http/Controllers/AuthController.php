<?php
namespace App\Http\Controllers;
use Illuminate\Http\Request; use Illuminate\Support\Facades\Auth;
class AuthController extends Controller { public function show(){return view('auth.login');} public function login(Request $r){$data=$r->validate(['email'=>'required|email','password'=>'required']); if(Auth::attempt($data,$r->boolean('remember')) && Auth::user()->is_active){$r->session()->regenerate(); return redirect()->intended('/');} Auth::logout(); return back()->withErrors(['email'=>'Email atau password tidak sesuai, atau akun nonaktif.'])->onlyInput('email');} public function logout(Request $r){Auth::logout();$r->session()->invalidate();$r->session()->regenerateToken();return redirect('/login');} }
