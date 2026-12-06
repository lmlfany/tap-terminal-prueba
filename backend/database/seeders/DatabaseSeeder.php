<?php

namespace Database\Seeders;

use App\Models\Profile;
use App\Models\Section;
use App\Models\User;
use Illuminate\Database\Seeder;
use App\Models\Product;
class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $sections = [
            ['key' => 'productos', 'name' => 'Productos'],
            ['key' => 'usuarios', 'name' => 'Usuarios'],
            ['key' => 'perfiles', 'name' => 'Perfiles'],
        ];

        foreach ($sections as $s) {
            Section::firstOrCreate(['key' => $s['key']], $s);
        }

        $admin = Profile::firstOrCreate(
            ['name' => 'Administrador'],
            ['sections' => array_column($sections, 'key')]
        );

        User::firstOrCreate(
            ['email' => 'admin@tapterminal.test'],
            [
                'name' => 'Administrador',
                'password' => 'Admin123*',
                'profile_ids' => [$admin->id],
            ]
        );
        foreach ([
            ['name' => 'Casco de seguridad', 'brand' => 'Truper', 'price' => 249.90],
            ['name' => 'Chaleco reflejante', 'brand' => 'Surtek', 'price' => 159.00],
            ['name' => 'Guantes de carga', 'brand' => 'Urrea', 'price' => 89.50],
        ] as $p) {
            Product::firstOrCreate(['name' => $p['name']], $p);
        }
    }
}
