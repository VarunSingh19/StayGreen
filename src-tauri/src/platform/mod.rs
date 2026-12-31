//! What the app needs from the PC. Another system is another file here.

pub mod windows;

/// Times are the PC's own milliseconds counter, which starts again from 0 about every 49 days.
pub trait System {
    fn clock_ms(&self) -> u32;
    /// When the PC last saw input: a person's, or our own key.
    fn last_input_ms(&self) -> u32;
    /// Presses a key that does nothing. The cursor never moves.
    fn press_key(&mut self);
    /// Holds the screen on, or lets go. Belongs to the thread that calls it.
    fn hold_screen(&mut self, on: bool);
}
