package com.mizius.control

import net.minecraft.client.input.CharacterEvent
import net.minecraft.client.input.KeyEvent

internal object ClientInputEventAccess {
    fun character(codepoint: Int, modifiers: Int): CharacterEvent = CharacterEvent(codepoint)

    fun key(code: Int, keycode: Int, modifiers: Int): KeyEvent = KeyEvent(code, keycode, modifiers, false)
}
