<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class ShopItem extends Model
{
    protected $fillable = ['name', 'type', 'image', 'description', 'theme_config', 'currency', 'price', 'is_active'];
    protected function casts(): array { return ['is_active' => 'boolean', 'theme_config' => 'array', 'price' => 'integer']; }
}
