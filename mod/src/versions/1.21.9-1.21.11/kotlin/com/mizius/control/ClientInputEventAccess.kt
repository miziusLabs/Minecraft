package com.mizius.control

import net.minecraft.client.input.CharacterEvent
import net.minecraft.client.input.KeyEvent

internal object ClientInputEventAccess {
    fun character(codepoint: Int, modifiers: Int): CharacterEvent = CharacterEvent(codepoint, modifiers)

    fun key(code: Int, scancode: Int, modifiers: Int): KeyEvent = KeyEvent(code, scancode, modifiers)
}
