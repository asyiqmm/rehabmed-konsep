<?php
namespace App\Http\Controllers;
use App\Models\User; use Illuminate\Http\Request; use Illuminate\Support\Facades\Hash;
class UserController extends Controller {
 public function index(){return view('users.index',['users'=>User::orderBy('name')->paginate(20)]);}
 public function store(Request $r){$d=$r->validate(['name'=>'required|max:150','email'=>'required|email|unique:users,email','password'=>'required|min:10','role'=>'required|in:admin,doctor,therapist,registration,verifier']);User::create(['name'=>$d['name'],'email'=>$d['email'],'password'=>Hash::make($d['password']),'role'=>$d['role'],'is_active'=>true]);return back()->with('success','Pengguna dibuat.');}
 public function update(Request $r,User $user){$d=$r->validate(['name'=>'required|max:150','role'=>'required|in:admin,doctor,therapist,registration,verifier','is_active'=>'required|boolean','password'=>'nullable|min:10']);$user->fill(['name'=>$d['name'],'role'=>$d['role'],'is_active'=>$d['is_active']]);if(!empty($d['password']))$user->password=Hash::make($d['password']);$user->save();return back()->with('success','Pengguna diperbarui.');}
}
