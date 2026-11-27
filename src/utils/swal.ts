import Swal from 'sweetalert2';

const baseCustomClass = {
  popup: 'rm-swal-popup',
  title: 'rm-swal-title',
  htmlContainer: 'rm-swal-html',
  actions: 'rm-swal-actions',
  confirmButton: 'rm-swal-confirm',
  cancelButton: 'rm-swal-cancel',
};

export async function confirmActionDialog(options: {
  title: string;
  text: string;
  confirmLabel: string;
  cancelLabel?: string;
}): Promise<boolean> {
  const result = await Swal.fire({
    icon: 'question',
    iconColor: '#05668d',
    title: options.title,
    text: options.text,
    showCancelButton: true,
    confirmButtonText: options.confirmLabel,
    cancelButtonText: options.cancelLabel ?? 'Batal',
    reverseButtons: true,
    buttonsStyling: false,
    customClass: baseCustomClass,
  });
  return result.isConfirmed;
}

export function notifySuccessToast(title: string): void {
  void Swal.fire({
    toast: true,
    position: 'top-end',
    icon: 'success',
    iconColor: '#05668d',
    title,
    showConfirmButton: false,
    timer: 2600,
    timerProgressBar: true,
    customClass: {
      popup: 'rm-swal-popup',
      title: 'rm-swal-title',
    },
  });
}

export async function showErrorDialog(options: {
  whatHappened: string;
  why: string;
  howToFix: string;
  retryLabel?: string;
}): Promise<boolean> {
  const result = await Swal.fire({
    icon: 'error',
    iconColor: '#b91c1c',
    title: options.whatHappened,
    html: `<p style="margin:0 0 8px">${options.why}</p><p style="margin:0;font-weight:600;color:#0f2936">${options.howToFix}</p>`,
    showCancelButton: Boolean(options.retryLabel),
    confirmButtonText: options.retryLabel ?? 'Tutup',
    cancelButtonText: 'Tutup',
    buttonsStyling: false,
    customClass: baseCustomClass,
  });
  return result.isConfirmed;
}
