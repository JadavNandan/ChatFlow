import { Button, Dialog, DialogActions, DialogContent, DialogTitle } from "@mui/material";

const ConfirmDialog = ({ open, title, message, confirmText = "Confirm", cancelText = "Cancel", onConfirm, onCancel, loading = false }) => {
    return (
        <Dialog open={open} onClose={loading ? undefined : onCancel} maxWidth="xs" fullWidth
            sx={{ "& .MuiDialog-paper": { borderRadius: "12px", padding: "8px", fontFamily: '"Plus Jakarta Sans", "Segoe UI", sans-serif', backgroundColor: "var(--cf-surface)", color: "var(--cf-text)", border: "1px solid var(--cf-border)" } }}>
            <DialogTitle sx={{ color: "var(--cf-text)", fontFamily: "inherit", fontSize: "20px", fontWeight: 600, lineHeight: 1.4, pb: 1 }}>
                {title}
            </DialogTitle>

            <DialogContent sx={{ color: "var(--cf-text-muted)", fontFamily: "inherit", fontSize: "14px", lineHeight: 1.7 }}>
                {message}
            </DialogContent>

            <DialogActions sx={{ p: 2, pt: 1, gap: 1 }}>
                <Button onClick={onCancel} color="inherit" disabled={loading}
                    sx={{ fontFamily: "inherit", fontSize: "13px", fontWeight: 600, borderRadius: "7px", color: "var(--cf-text-secondary)" }}>
                    {cancelText}
                </Button>
                <Button onClick={onConfirm} color="error" variant="contained" disabled={loading}
                    sx={{ fontFamily: "inherit", fontSize: "13px", fontWeight: 600, borderRadius: "7px", boxShadow: "none", "&:hover": { boxShadow: "none" } }}>
                    {loading ? "Please wait..." : confirmText}
                </Button>
            </DialogActions>
        </Dialog>
    );
};

export default ConfirmDialog;

