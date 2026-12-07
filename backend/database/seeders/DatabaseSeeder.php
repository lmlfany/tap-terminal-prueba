<?php

namespace Database\Seeders;

use App\Models\Product;
use App\Models\Profile;
use App\Models\Section;
use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $sections = [
            ['key' => 'productos', 'name' => 'Productos'],
            ['key' => 'usuarios', 'name' => 'Usuarios'],
            ['key' => 'perfiles', 'name' => 'Perfiles'],
            ['key' => 'bitacora', 'name' => 'Bitácora'],
        ];

        foreach ($sections as $s) {
            Section::firstOrCreate(['key' => $s['key']], $s);
        }

        $admin = Profile::firstOrCreate(
            ['name' => 'Administrador']
        );
        $admin->update(['sections' => array_column($sections, 'key')]);

        User::firstOrCreate(
            ['email' => 'admin@tapterminal.test'],
            [
                'name' => 'Administrador',
                'password' => 'Admin123*',
                'profile_ids' => [$admin->id],
            ]
        );
        foreach ([
            ['name' => 'Sketchbook A5 papel marfil', 'brand' => 'Canson', 'price' => 189.00],
            ['name' => 'Set de marcadores de alcohol 48 pzas', 'brand' => 'Ohuhu', 'price' => 899.00],
            ['name' => 'Peluche de gatito 25 cm', 'brand' => 'Kawaii Shop', 'price' => 349.50],
            ['name' => 'Stickers holográficos ilustrados', 'brand' => 'Fany Art', 'price' => 65.00],
            ['name' => 'Figura coleccionable de vinil', 'brand' => 'Funko', 'price' => 399.00],
            ['name' => 'Puntas de repuesto para lápiz digital', 'brand' => 'Huion', 'price' => 129.90],
        ] as $p) {
            Product::firstOrCreate(['name' => $p['name']], $p);
        }
    }
}
