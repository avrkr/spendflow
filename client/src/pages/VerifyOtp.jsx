import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import AuthLayout from '../components/AuthLayout';
import { Loader2, RefreshCw } from 'lucide-react';

const VerifyOtp = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const { verifyOtp, resendOtp, user } = useAuth();

    // Get email from router state or from auth context if partially logged in (though we don't save partial)
    // Or if accessing directly without state, we might need to ask for email. 
    // For now, assume state or fallback to manual entry if missing (not implemented in UI but good for logic).
    const email = location.state?.email || user?.email;

    const [code, setCode] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [resendLoading, setResendLoading] = useState(false);
    const [message, setMessage] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setIsLoading(true);

        if (!email) {
            setError('Email is missing. Please sign up or login again.');
            setIsLoading(false);
            return;
        }

        try {
            await verifyOtp(email, code);
            navigate('/');
        } catch (err) {
            setError(err.response?.data?.message || 'Invalid code');
        } finally {
            setIsLoading(false);
        }
    };

    const handleResend = async () => {
        setResendLoading(true);
        setMessage('');
        setError('');
        try {
            await resendOtp(email);
            setMessage('Code resent successfully!');
        } catch (err) {
            setError('Failed to resend code');
        } finally {
            setResendLoading(false);
        }
    };

    if (!email) {
        return (
            <AuthLayout title="Verify Account">
                <div className="text-center text-red-500">
                    Error: No email provided. Please <a href="/login" className="underline">Login</a> again.
                </div>
            </AuthLayout>
        );
    }

    return (
        <AuthLayout title="Verify your email" subtitle={`We sent a code to ${email}`}>
            <form className="space-y-6" onSubmit={handleSubmit}>
                {error && (
                    <div className="bg-red-50 text-red-500 text-sm p-3 rounded-md border border-red-100">
                        {error}
                    </div>
                )}
                {message && (
                    <div className="bg-green-50 text-green-600 text-sm p-3 rounded-md border border-green-100">
                        {message}
                    </div>
                )}

                <div>
                    <label htmlFor="code" className="block text-sm font-medium text-gray-700">
                        Verification Code
                    </label>
                    <div className="mt-1">
                        <input
                            id="code"
                            name="code"
                            type="text"
                            required
                            value={code}
                            onChange={(e) => setCode(e.target.value)}
                            className="focus:ring-teal-500 focus:border-teal-500 block w-full border-gray-300 rounded-md py-3 px-4 text-center text-2xl tracking-widest border"
                            placeholder="123456"
                            maxLength={6}
                        />
                    </div>
                    <p className="mt-2 text-xs text-gray-500 text-center">
                        Check your spam folder if you don't see the email.
                    </p>
                </div>

                <div>
                    <button
                        type="submit"
                        disabled={isLoading}
                        className="w-full flex justify-center py-2.5 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-teal-600 hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500 disabled:opacity-70"
                    >
                        {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Verify Account'}
                    </button>
                </div>
            </form>

            <div className="mt-6 text-center">
                <button
                    onClick={handleResend}
                    disabled={resendLoading}
                    className="text-sm font-medium text-teal-600 hover:text-teal-500 flex items-center justify-center w-full"
                >
                    {resendLoading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <RefreshCw className="w-4 h-4 mr-2" />}
                    Resend Code
                </button>
            </div>
        </AuthLayout>
    );
};

export default VerifyOtp;
