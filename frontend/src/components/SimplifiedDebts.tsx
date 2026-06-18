import React from 'react';

interface Debt {
    from_id: number;
    from_username: string;
    to_id: number;
    to_username: string;
    amount: number;
    currency?: string;
}

interface SimplifiedDebtsProps {
    debts: Debt[];
    currentUserId?: number;
}

const SimplifiedDebts: React.FC<SimplifiedDebtsProps> = ({ debts, currentUserId }) => {
    if (debts.length === 0) return (
        <div className="bg-green-50 p-4 rounded-xl text-green-700 text-center border border-green-100">
            All settled up! No debts.
        </div>
    );

    return (
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
            <h3 className="font-bold text-gray-800 mb-4">Simplified Debts</h3>
            <div className="space-y-3">
                {debts.map((debt, idx) => {
                    const isMePayer = debt.from_id === currentUserId;
                    const isMePayee = debt.to_id === currentUserId;

                    let bgColor = 'bg-gray-50';
                    let textColor = 'text-gray-800';
                    let borderColor = 'border-transparent';

                    if (isMePayer) {
                        bgColor = 'bg-red-50';
                        textColor = 'text-red-700';
                        borderColor = 'border-red-100';
                    } else if (isMePayee) {
                        bgColor = 'bg-green-50';
                        textColor = 'text-green-700';
                        borderColor = 'border-green-100';
                    }

                    return (
                        <div key={idx} className={`flex flex-col sm:flex-row items-center justify-between p-3 rounded-xl border gap-3 ${bgColor} ${borderColor}`}>
                            <div className="flex items-center gap-2 w-full sm:w-auto">
                                <div className="flex items-center gap-2">
                                    <div className="w-8 h-8 bg-white/50 rounded-full flex items-center justify-center text-xs font-bold text-gray-600 shadow-sm shrink-0">
                                        {debt.from_username[0].toUpperCase()}
                                    </div>
                                    <span className="font-medium text-gray-700 text-sm truncate max-w-[80px] sm:max-w-[120px]" title={debt.from_username}>
                                        {debt.from_username}
                                    </span>
                                </div>

                                <span className="text-gray-400 text-xs px-2">➔</span>

                                <div className="flex items-center gap-2">
                                    <div className="w-8 h-8 bg-white/50 rounded-full flex items-center justify-center text-xs font-bold text-gray-600 shadow-sm shrink-0">
                                        {debt.to_username[0].toUpperCase()}
                                    </div>
                                    <span className="font-medium text-gray-700 text-sm truncate max-w-[80px] sm:max-w-[120px]" title={debt.to_username}>
                                        {debt.to_username}
                                    </span>
                                </div>
                            </div>

                            <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
                                {(isMePayer || isMePayee) && (
                                    <div className="text-[10px] uppercase font-bold opacity-70">
                                        {isMePayer ? 'You Owe' : 'Owes You'}
                                    </div>
                                )}
                                <span className={`font-bold text-lg ${textColor}`}>
                                    {debt.currency === 'EUR' ? '€' : debt.currency === 'GBP' ? '£' : '$'}{debt.amount}
                                </span>
                            </div>
                        </div>
                    );
                })}
            </div>
            <p className="text-xs text-gray-400 mt-4 text-center">
                *Calculated to minimize transactions
            </p>
        </div>
    );
};

export default SimplifiedDebts;
