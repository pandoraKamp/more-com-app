export const getCancellationPolicyText = (policy: number | undefined) => {
  switch (policy) {
    case 0:
      return 'Cancellations are not allowed.';
    case 1:
      return 'Cancellations are allowed. Please contact the organizer.';
    case 2:
      return 'Cancellations are allowed any time before the event.';
    case 3:
      return 'Cancellations are allowed up to 7 days before the event.';
    case 4:
      return 'Cancellations are allowed up to 14 days before the event.';
    default:
      return 'Cancellations are not allowed.';
  }
};
