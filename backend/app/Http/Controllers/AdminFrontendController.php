<?php

namespace App\Http\Controllers;

use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpFoundation\RedirectResponse;

class AdminFrontendController extends Controller
{
    public function index(): RedirectResponse
    {
        return redirect()->to('/admin/login');
    }

    public function login(): BinaryFileResponse
    {
        return $this->frontendFile('login.html');
    }

    public function page(string $page): BinaryFileResponse
    {
        $filename = str_ends_with($page, '.html') ? $page : $page.'.html';

        abort_unless(preg_match('/^[a-z0-9-]+\.html$/i', $filename) === 1, 404);

        return $this->frontendFile('admin/'.$filename);
    }

    public function asset(string $type, string $path): BinaryFileResponse
    {
        abort_unless(in_array($type, ['css', 'images', 'js', 'layout'], true), 404);

        return $this->frontendFile($type.'/'.$path);
    }

    private function frontendFile(string $path): BinaryFileResponse
    {
        $root = realpath(base_path('../admin frontend'));
        abort_unless($root !== false, 404);

        $file = realpath($root.DIRECTORY_SEPARATOR.str_replace(['/', '\\'], DIRECTORY_SEPARATOR, $path));
        abort_unless(
            $file !== false
            && str_starts_with($file, $root.DIRECTORY_SEPARATOR)
            && is_file($file),
            404,
        );

        return response()->file($file, ['Cache-Control' => 'no-cache']);
    }
}
